<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ApprovalWorkflow\Support\ApprovalEngine as Engine;
use App\Modules\Company\HR\Support\Hr;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Approval inbox, request detail and actions. */
final class ApprovalCenterController extends Controller
{
    public function __construct(private readonly Engine $engine) {}

    public function dashboard(Request $request): JsonResponse
    {
        $u = $request->user();
        $pending = DB::table('approval_requests')->whereNull('deleted_at')->whereIn('status', ['pending', 'escalated'])->get();
        $mine = $pending->filter(fn ($r) => $this->engine->canAct($u, $r) && (int) $r->created_by !== $u->id);
        $isAdmin = Hr::isAdmin($u);
        $overdue = fn ($c) => $c->filter(fn ($r) => $r->due_at && now()->greaterThan($r->due_at))->count();
        $recent = DB::table('approval_requests')->whereNull('deleted_at')->where('completed_at', '>=', now()->subDays(90));
        $turn = (clone $recent)->where('status', 'approved')->get(['created_at', 'completed_at'])->map(fn ($r) => \Carbon\Carbon::parse($r->created_at)->diffInMinutes($r->completed_at) / 60);
        $scope = $isAdmin ? $pending : $pending->filter(fn ($r) => (int) $r->created_by === $u->id);

        return response()->json(['data' => [
            'waiting_for_me' => $mine->count(), 'waiting_overdue' => $overdue($mine),
            'my_open_requests' => $pending->where('created_by', $u->id)->count(),
            'all_open' => $isAdmin ? $pending->count() : null, 'all_overdue' => $isAdmin ? $overdue($pending) : null, 'escalated' => $scope->where('status', 'escalated')->count(),
            'approved_30d' => DB::table('approval_requests')->whereNull('deleted_at')->where('status', 'approved')->where('completed_at', '>=', now()->subDays(30))->when(! $isAdmin, fn ($q) => $q->where('created_by', $u->id))->count(),
            'rejected_30d' => DB::table('approval_requests')->whereNull('deleted_at')->where('status', 'rejected')->where('completed_at', '>=', now()->subDays(30))->when(! $isAdmin, fn ($q) => $q->where('created_by', $u->id))->count(),
            'avg_turnaround_hours' => $turn->count() ? round($turn->avg(), 1) : null,
            'by_type' => collect(Engine::TYPES)->map(fn ($label, $t) => ['type' => $t, 'label' => $label, 'count' => $scope->where('reference_type', $t)->count()])->filter(fn ($x) => $x['count'])->values(),
        ]]);
    }

    /** scope: waiting (default) | mine | all(admin) ; filters: status, type, search */
    public function inbox(Request $request): JsonResponse
    {
        $u = $request->user();
        $scope = $request->query('scope', 'waiting');
        abort_if($scope === 'all' && ! Hr::isAdmin($u), 403, 'Only admins can see every request.');

        $q = DB::table('approval_requests as r')->whereNull('r.deleted_at')
            ->when($request->query('type'), fn ($b, $v) => $b->where('r.reference_type', $v))
            ->when($request->query('search'), fn ($b, $s) => $b->where('r.title', 'like', "%{$s}%"))
            ->when($request->query('status'), fn ($b, $v) => $v === 'open' ? $b->whereIn('r.status', ['pending', 'escalated']) : $b->where('r.status', $v))
            ->when($scope === 'mine', fn ($b) => $b->where('r.created_by', $u->id))
            ->when($scope === 'waiting', fn ($b) => $b->whereIn('r.status', ['pending', 'escalated']))
            ->orderByDesc('r.id')->limit(300);

        $rows = collect($q->get(['r.*']));
        if ($scope === 'waiting') {
            $rows = $rows->filter(fn ($r) => $this->engine->canAct($u, $r) && (int) $r->created_by !== $u->id)->values();
        }

        return response()->json(['data' => $this->present($rows, $u)]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $u = $request->user();
        $r = $this->engine->request($id);
        $isInvolved = (int) $r->created_by === $u->id || Hr::isAdmin($u) || $this->engine->approvers($r)->contains($u->id)
            || DB::table('approval_actions')->where('approval_request_id', $id)->where('actor_id', $u->id)->exists();
        abort_unless($isInvolved, 403, 'You are not part of this approval.');

        $wf = DB::table('approval_workflows')->find($r->workflow_id);
        $levels = $this->engine->levels((int) $r->workflow_id);
        $roles = DB::table('roles')->pluck('name', 'id');
        $users = DB::table('users')->pluck('name', 'id');
        $actions = DB::table('approval_actions')->where('approval_request_id', $id)->orderBy('acted_at')->orderBy('id')->get();
        $names = $users;

        $levelRows = $levels->map(function ($l) use ($r, $roles, $users, $actions, $names) {
            $done = $actions->first(fn ($a) => (int) $a->level_id === (int) $l->id && in_array($a->action, ['approved', 'rejected'], true));
            $state = $done ? $done->action : ((int) $l->sequence === (int) $r->current_level && in_array($r->status, ['pending', 'escalated'], true) ? 'current' : ((int) $l->sequence < (int) $r->current_level ? 'skipped' : 'upcoming'));
            $who = $l->approver_type === 'user' ? ($users[$l->approver_user_id] ?? 'User') : ($l->approver_type === 'manager' ? "Requester's manager" : ($roles[$l->approver_role_id] ?? 'Role'));

            return ['sequence' => $l->sequence, 'name' => $l->name ?: "Level {$l->sequence}", 'approver' => $who, 'approver_type' => $l->approver_type, 'sla_hours' => $l->escalation_hours, 'state' => $state,
                'acted_by' => $done ? ($names[$done->actor_id] ?? null) : null, 'acted_at' => $done?->acted_at, 'remarks' => $done?->remarks,
                'eligible' => $state === 'current' ? $this->engine->approvers($r, $l)->map(fn ($uid) => $users[$uid] ?? null)->filter()->values() : null];
        });
        $entity = $this->engine->entity($r->reference_type, (int) $r->reference_id);
        $row = $this->present(collect([$r]), $u)[0];

        return response()->json(['data' => $row + [
            'reason' => $r->reason, 'workflow' => $wf ? ['id' => $wf->id, 'name' => $wf->name] : null, 'levels' => $levelRows,
            'timeline' => $actions->map(fn ($a) => ['action' => $a->action, 'actor' => $names[$a->actor_id] ?? null, 'remarks' => $a->remarks, 'at' => $a->acted_at, 'channel' => $a->channel, 'system' => $a->action === 'escalated' && str_starts_with((string) $a->remarks, 'SLA')])->values(),
            'entity' => $entity ? ['lines' => array_values(array_filter($entity['lines'], fn ($l) => $l[1] !== null && $l[1] !== '')), 'link' => $entity['link']] : null,
            'can_cancel' => in_array($r->status, ['pending', 'escalated'], true) && ((int) $r->created_by === $u->id || Hr::isAdmin($u)),
            'can_remind' => in_array($r->status, ['pending', 'escalated'], true) && ((int) $r->created_by === $u->id || Hr::isAdmin($u)),
        ]]);
    }

    public function candidates(Request $request): JsonResponse
    {
        $type = (string) $request->query('type');
        abort_unless(isset(Engine::TYPES[$type]), 422, 'Unknown type.');

        return response()->json(['data' => $this->engine->candidates($type)]);
    }

    /** Which workflow would a request like this get? (used by the “new request” form and the workflow simulator) */
    public function resolve(Request $request): JsonResponse
    {
        $type = (string) $request->query('type');
        abort_unless(isset(Engine::TYPES[$type]), 422, 'Unknown type.');
        $amount = $request->query('amount') !== null && $request->query('amount') !== '' ? (float) $request->query('amount') : null;
        $wf = $this->engine->resolveWorkflow($type, $amount, $request->integer('project_id') ?: null, $request->integer('department_id') ?: null);
        if (! $wf) { return response()->json(['data' => null]); }
        $roles = DB::table('roles')->pluck('name', 'id');
        $users = DB::table('users')->pluck('name', 'id');

        return response()->json(['data' => ['id' => $wf->id, 'name' => $wf->name, 'levels' => $this->engine->levels((int) $wf->id)->map(fn ($l) => [
            'sequence' => $l->sequence, 'name' => $l->name, 'sla_hours' => $l->escalation_hours,
            'approver' => $l->approver_type === 'user' ? ($users[$l->approver_user_id] ?? 'User') : ($l->approver_type === 'manager' ? "Requester's manager" : ($roles[$l->approver_role_id] ?? 'Role')),
            'escalates_to' => $roles[$l->escalate_to_role_id] ?? null,
        ])->values()]]);
    }

    public function submit(Request $request): JsonResponse
    {
        $d = $request->validate(['reference_type' => 'required|string|max:30', 'reference_id' => 'required|integer', 'workflow_id' => 'nullable|integer|exists:approval_workflows,id', 'reason' => 'nullable|string|max:1000']);
        $id = $this->engine->submit($request->user(), $d['reference_type'], (int) $d['reference_id'], $d['workflow_id'] ?? null, $d['reason'] ?? null);

        return response()->json(['data' => $this->present(collect([$this->engine->request($id)]), $request->user())[0]], 201);
    }

    public function act(Request $request, int $id): JsonResponse
    {
        $d = $request->validate(['action' => 'required|in:approved,rejected', 'remarks' => 'nullable|string|max:1000', 'channel' => 'nullable|in:app,mobile,email']);
        $r = $this->engine->act($request->user(), $id, $d['action'], $d['remarks'] ?? null, $d['channel'] ?? 'app');

        return response()->json(['data' => $this->present(collect([$r]), $request->user())[0]]);
    }

    public function comment(Request $request, int $id): JsonResponse
    {
        $d = $request->validate(['text' => 'required|string|max:1000']);
        $this->engine->comment($request->user(), $id, $d['text']);

        return response()->json(['message' => 'Comment added.']);
    }

    public function cancel(Request $request, int $id): JsonResponse
    {
        $this->engine->cancel($request->user(), $id, $request->input('remarks'));

        return response()->json(['message' => 'Request cancelled.']);
    }

    public function remind(Request $request, int $id): JsonResponse
    {
        $this->engine->remind($request->user(), $id);

        return response()->json(['message' => 'Approvers reminded.']);
    }

    /** Admin: run the SLA / reminder / escalation job now. */
    public function process(Request $request): JsonResponse
    {
        abort_unless(Hr::isAdmin($request->user()), 403);

        return response()->json(['data' => $this->engine->process()]);
    }

    /* ----------------------------------------------------------------------- */

    private function present($rows, $u): array
    {
        $names = DB::table('users')->pluck('name', 'id');
        $projects = DB::table('projects')->pluck('name', 'id');
        $levelNames = DB::table('approval_levels')->whereNull('deleted_at')->get()->keyBy(fn ($l) => $l->workflow_id.'-'.$l->sequence);
        $totals = DB::table('approval_levels')->whereNull('deleted_at')->groupBy('workflow_id')->selectRaw('workflow_id, COUNT(*) c')->pluck('c', 'workflow_id');

        return $rows->map(function ($r) use ($u, $names, $projects, $levelNames, $totals) {
            $open = in_array($r->status, ['pending', 'escalated'], true);
            $lvl = $levelNames[$r->workflow_id.'-'.$r->current_level] ?? null;

            return [
                'id' => $r->id, 'type' => $r->reference_type, 'type_label' => Engine::TYPES[$r->reference_type] ?? $r->reference_type, 'reference_id' => $r->reference_id,
                'title' => $r->title ?: (Engine::TYPES[$r->reference_type] ?? 'Request').' #'.$r->reference_id, 'amount' => $r->amount !== null ? (float) $r->amount : null,
                'project' => $projects[$r->project_id] ?? null, 'requester' => $names[$r->created_by] ?? null, 'requester_id' => $r->created_by, 'status' => $r->status,
                'current_level' => $r->current_level, 'levels_count' => (int) ($totals[$r->workflow_id] ?? 1), 'level_name' => $lvl->name ?? null,
                'due_at' => $r->due_at, 'overdue' => $open && $r->due_at && now()->greaterThan($r->due_at), 'escalated' => (int) $r->escalation_count > 0,
                'waiting' => $open ? $this->engine->waiting($r) : null, 'created_at' => $r->created_at, 'completed_at' => $r->completed_at,
                'can_act' => $this->engine->canAct($u, $r),
            ];
        })->all();
    }
}
