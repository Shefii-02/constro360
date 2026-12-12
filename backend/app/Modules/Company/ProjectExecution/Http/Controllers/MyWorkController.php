<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Company\HR\Support\Hr;
use App\Modules\Company\ProjectExecution\Models\Task;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * To-do list and personal schedule.
 *  - Everyone: sees tasks assigned to them or created by them, and can add, edit and tick off their own.
 *  - Project Manager: also sees and manages tasks on the projects they run, and can assign to their team.
 *  - Admin (Super Admin / CEO / HR Manager): sees every task and can assign to anyone.
 */
final class MyWorkController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $f = $request->validate([
            'scope' => ['nullable', Rule::in(['mine', 'team', 'all'])],
            'assigned_to' => ['nullable', 'integer'],
            'project_id' => ['nullable', 'integer'],
            'status' => ['nullable', Rule::in(['active', 'open', 'in_progress', 'completed', 'cancelled', 'all'])],
            'priority' => ['nullable', Rule::in(['low', 'medium', 'high'])],
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        $base = $this->visible($user)
            ->when($f['assigned_to'] ?? null, fn ($q, $id) => $q->where('assigned_to', $id))
            ->when(($f['scope'] ?? 'mine') === 'mine' && empty($f['assigned_to']), fn ($q) => $q->where(fn ($w) => $w->where('assigned_to', $user->id)->orWhere(fn ($x) => $x->whereNull('assigned_to')->where('created_by', $user->id))))
            ->when($f['project_id'] ?? null, fn ($q, $id) => $q->where('project_id', $id))
            ->when($f['priority'] ?? null, fn ($q, $v) => $q->where('priority', $v))
            ->when($f['search'] ?? null, fn ($q, $s) => $q->where('title', 'like', "%{$s}%"));

        $status = $f['status'] ?? 'active';
        $today = now()->toDateString();

        $rows = (clone $base)
            ->when($status === 'active', fn ($q) => $q->whereIn('status', ['open', 'in_progress']))
            ->when(! in_array($status, ['active', 'all'], true), fn ($q) => $q->where('status', $status))
            ->with(['assignedTo:id,name', 'creator:id,name', 'project:id,name,project_code'])
            ->orderByRaw("status IN ('completed','cancelled')")
            ->orderByRaw('due_date IS NULL')->orderBy('due_date')
            ->orderByRaw("FIELD(priority,'high','medium','low')")->orderBy('id')
            ->limit(500)->get();

        $counts = (clone $base)->select('status', DB::raw('count(*) c'))->groupBy('status')->pluck('c', 'status');
        $live = (clone $base)->whereIn('status', ['open', 'in_progress']);

        return response()->json([
            'data' => $rows->map(fn (Task $t) => $this->format($t, $user)),
            'summary' => [
                'open' => (int) ($counts['open'] ?? 0) + (int) ($counts['in_progress'] ?? 0),
                'completed' => (int) ($counts['completed'] ?? 0),
                'overdue' => (clone $live)->whereDate('due_date', '<', $today)->count(),
                'due_today' => (clone $live)->whereDate('due_date', $today)->count(),
                'high_priority' => (clone $live)->where('priority', 'high')->count(),
            ],
            'viewer' => ['is_admin' => Hr::isAdmin($user), 'is_manager' => Hr::isProjectManager($user)],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $d = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:2000'],
            'priority' => ['nullable', Rule::in(['low', 'medium', 'high'])],
            'due_date' => ['nullable', 'date'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
        ]);

        $d['assigned_to'] = $d['assigned_to'] ?? $user->id;
        $this->assertCanAssign($user, (int) $d['assigned_to'], $d['project_id'] ?? null);

        $task = Task::create($d + ['created_by' => $user->id, 'status' => 'open', 'priority' => $d['priority'] ?? 'medium']);

        return response()->json(['data' => $this->format($task->load(['assignedTo:id,name', 'creator:id,name', 'project:id,name,project_code']), $user)], 201);
    }

    public function update(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();
        $this->assertCanEdit($user, $task);

        $d = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:200'],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'priority' => ['sometimes', Rule::in(['low', 'medium', 'high'])],
            'due_date' => ['sometimes', 'nullable', 'date'],
            'project_id' => ['sometimes', 'nullable', 'integer', 'exists:projects,id'],
            'assigned_to' => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
            'status' => ['sometimes', Rule::in(['open', 'in_progress', 'completed', 'cancelled'])],
        ]);

        // Re-pointing a task at someone else is a manager/admin action.
        if (array_key_exists('assigned_to', $d) && (int) $d['assigned_to'] !== (int) $task->assigned_to) {
            $this->assertCanAssign($user, (int) ($d['assigned_to'] ?? $user->id), $d['project_id'] ?? $task->project_id);
        }
        if (array_key_exists('status', $d)) {
            $d['completed_at'] = $d['status'] === 'completed' ? now() : null;
        }
        $task->update($d);

        return response()->json(['data' => $this->format($task->fresh(['assignedTo:id,name', 'creator:id,name', 'project:id,name,project_code']), $user)]);
    }

    public function destroy(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();
        $this->assertCanEdit($user, $task);
        // The person a task was assigned to can tick it off, but only its creator or a manager removes it.
        if (! Hr::isAdmin($user) && (int) $task->created_by !== $user->id && ! $this->managesProject($user, $task->project_id)) {
            abort(403, 'Only the person who created this task, or a manager, can delete it.');
        }
        $task->delete();

        return response()->json(null, 204);
    }

    /** Personal schedule: tasks due, snags to fix, approved leave and holidays, day by day. */
    public function schedule(Request $request): JsonResponse
    {
        $user = $request->user();
        $d = $request->validate([
            'from' => ['required', 'date'],
            'to' => ['required', 'date', 'after_or_equal:from'],
            'user_id' => ['nullable', 'integer'],
        ]);
        $from = CarbonImmutable::parse($d['from'])->startOfDay();
        $to = CarbonImmutable::parse($d['to'])->startOfDay();
        abort_if($from->diffInDays($to) > 70, 422, 'Choose a window of at most 70 days.');

        // Admins can look at anyone's schedule; everyone else sees their own.
        $target = $user->id;
        if (! empty($d['user_id']) && (int) $d['user_id'] !== $user->id) {
            abort_unless(Hr::isAdmin($user) || $this->canSeeUser($user, (int) $d['user_id']), 403, 'You can only view your own schedule or your team\'s.');
            $target = (int) $d['user_id'];
        }

        $days = [];
        for ($c = $from; $c->lte($to); $c = $c->addDay()) {
            $days[$c->toDateString()] = ['tasks' => [], 'snags' => [], 'leave' => null, 'holiday' => null];
        }
        $f = $from->toDateString();
        $t = $to->toDateString();
        $today = now()->toDateString();

        Task::query()->where('assigned_to', $target)->whereBetween('due_date', [$f, $t])->with('project:id,name')->get()
            ->each(function (Task $x) use (&$days, $today) {
                $day = $x->due_date->toDateString();
                $days[$day]['tasks'][] = [
                    'id' => $x->id, 'title' => $x->title, 'status' => $x->status, 'priority' => $x->priority,
                    'project' => $x->project?->name, 'overdue' => ! in_array($x->status, ['completed', 'cancelled'], true) && $day < $today,
                ];
            });

        DB::table('snags')->where('assigned_to', $target)->whereNull('deleted_at')->where('status', '!=', 'closed')->whereBetween('due_date', [$f, $t])->get(['id', 'seq', 'title', 'priority', 'status', 'due_date'])
            ->each(function ($s) use (&$days, $today) {
                $days[substr($s->due_date, 0, 10)]['snags'][] = ['id' => $s->id, 'title' => $s->title, 'code' => sprintf('SNAG-%04d', $s->seq), 'priority' => $s->priority, 'overdue' => substr($s->due_date, 0, 10) < $today];
            });

        DB::table('hr_holidays')->whereBetween('holiday_date', [$f, $t])->get(['holiday_date', 'name', 'optional'])
            ->each(function ($h) use (&$days) {
                $days[substr($h->holiday_date, 0, 10)]['holiday'] = ['name' => $h->name, 'optional' => (bool) $h->optional];
            });

        $emp = DB::table('employees')->whereNull('deleted_at')->where('user_id', $target)->value('id');
        if ($emp) {
            DB::table('hr_leave_requests')->where('employee_id', $emp)->whereIn('status', ['approved', 'pending'])->where('from_date', '<=', $t)->where('to_date', '>=', $f)->get(['from_date', 'to_date', 'status', 'half_day'])
                ->each(function ($l) use (&$days) {
                    foreach (array_keys($days) as $day) {
                        if ($day >= substr($l->from_date, 0, 10) && $day <= substr($l->to_date, 0, 10)) {
                            $days[$day]['leave'] = ['status' => $l->status, 'half_day' => (bool) $l->half_day];
                        }
                    }
                });
        }

        return response()->json(['data' => ['from' => $f, 'to' => $t, 'today' => $today, 'user_id' => $target, 'days' => $days]]);
    }

    /* ---------------------------------------------------------------- access */

    private function visible(User $user)
    {
        $q = Task::query();
        if (Hr::isAdmin($user)) {
            return $q;
        }
        $managed = Hr::isProjectManager($user) ? Hr::managedProjectIds($user) : [];

        return $q->where(fn ($w) => $w->where('assigned_to', $user->id)->orWhere('created_by', $user->id)->when($managed, fn ($x) => $x->orWhereIn('project_id', $managed)));
    }

    private function managesProject(User $user, ?int $projectId): bool
    {
        return $projectId && Hr::isProjectManager($user) && in_array($projectId, Hr::managedProjectIds($user), true);
    }

    private function canSeeUser(User $user, int $otherUserId): bool
    {
        if (! Hr::isProjectManager($user)) {
            return false;
        }
        $team = DB::table('project_teams')->whereIn('project_id', Hr::managedProjectIds($user))->pluck('user_id')->all();

        return in_array($otherUserId, $team, true);
    }

    private function assertCanEdit(User $user, Task $task): void
    {
        $ok = Hr::isAdmin($user) || (int) $task->assigned_to === $user->id || (int) $task->created_by === $user->id || $this->managesProject($user, $task->project_id);
        abort_unless($ok, 403, 'This task is not yours to change.');
    }

    private function assertCanAssign(User $user, int $assignee, ?int $projectId): void
    {
        if ($assignee === $user->id || Hr::isAdmin($user)) {
            return;
        }
        if ($this->canSeeUser($user, $assignee) || ($this->managesProject($user, $projectId))) {
            return;
        }
        throw ValidationException::withMessages(['assigned_to' => 'You can only assign tasks to yourself, or to your project team if you manage a project.']);
    }

    private function format(Task $t, User $viewer): array
    {
        $today = now()->toDateString();
        $due = $t->due_date?->toDateString();
        $canEdit = Hr::isAdmin($viewer) || (int) $t->assigned_to === $viewer->id || (int) $t->created_by === $viewer->id || $this->managesProject($viewer, $t->project_id);

        return [
            'id' => $t->id,
            'title' => $t->title,
            'description' => $t->description,
            'priority' => $t->priority,
            'status' => $t->status,
            'due_date' => $due,
            'is_overdue' => $due && $due < $today && in_array($t->status, ['open', 'in_progress'], true),
            'completed_at' => $t->completed_at?->toIso8601String(),
            'project' => $t->project ? ['id' => $t->project->id, 'name' => $t->project->name, 'code' => $t->project->project_code] : null,
            'assignee' => $t->assignedTo ? ['id' => $t->assignedTo->id, 'name' => $t->assignedTo->name] : null,
            'created_by' => $t->creator ? ['id' => $t->creator->id, 'name' => $t->creator->name] : null,
            'can_edit' => $canEdit,
            'can_delete' => Hr::isAdmin($viewer) || (int) $t->created_by === $viewer->id || $this->managesProject($viewer, $t->project_id),
        ];
    }
}
