<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Quality\Support\Qms;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Non-conformance reports: raise, assign, work through corrective / preventive actions, verify and close. */
final class NcrHubController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $today = now()->toDateString();
        $q = DB::table('ncrs as n')->whereNull('n.deleted_at')->leftJoin('projects as p', 'p.id', '=', 'n.project_id')->leftJoin('users as a', 'a.id', '=', 'n.assigned_to')
            ->when($request->query('project_id'), fn ($b, $v) => $b->where('n.project_id', $v))
            ->when($request->query('status'), fn ($b, $v) => $v === 'open_all' ? $b->whereIn('n.status', Qms::OPEN) : ($v === 'overdue' ? $b->whereIn('n.status', Qms::OPEN)->whereDate('n.due_date', '<', $today) : $b->where('n.status', $v)))
            ->when($request->query('severity'), fn ($b, $v) => $b->where('n.severity', $v))
            ->when($request->query('category'), fn ($b, $v) => $b->where('n.category', $v))
            ->when($request->query('assigned_to'), fn ($b, $v) => $b->where('n.assigned_to', $v))
            ->when($request->query('search'), fn ($b, $s) => $b->where(fn ($w) => $w->where('n.title', 'like', "%{$s}%")->orWhere('n.ncr_no', 'like', "%{$s}%")->orWhere('n.description', 'like', "%{$s}%")))
            ->orderByRaw("FIELD(n.severity,'critical','major','minor')")->orderByDesc('n.id');
        $p = $q->paginate((int) $request->query('per_page', 20), ['n.*', 'p.name as project', 'a.name as assignee']);
        $ids = collect($p->items())->pluck('id');
        $acts = DB::table('corrective_actions')->whereNull('deleted_at')->whereIn('ncr_id', $ids)->groupBy('ncr_id')->selectRaw("ncr_id, COUNT(*) total, SUM(status='completed') done")->get()->keyBy('ncr_id');

        return response()->json(['data' => collect($p->items())->map(function ($n) use ($acts, $today) {
            $open = in_array($n->status, Qms::OPEN, true);

            return (array) $n + ['age_days' => (int) \Carbon\Carbon::parse($n->created_at)->diffInDays($n->closed_at ?? now()), 'overdue' => $open && $n->due_date && substr((string) $n->due_date, 0, 10) < $today,
                'actions_total' => (int) ($acts[$n->id]->total ?? 0), 'actions_done' => (int) ($acts[$n->id]->done ?? 0)];
        }), 'meta' => ['current_page' => $p->currentPage(), 'last_page' => $p->lastPage(), 'per_page' => $p->perPage(), 'total' => $p->total()]]);
    }

    public function show(int $id): JsonResponse
    {
        $n = $this->find($id);
        $users = DB::table('users')->pluck('name', 'id');
        $open = in_array($n->status, Qms::OPEN, true);

        return response()->json(['data' => (array) $n + [
            'project' => DB::table('projects')->where('id', $n->project_id)->value('name'), 'assignee' => $users[$n->assigned_to] ?? null, 'raised_by_name' => $users[$n->raised_by] ?? null, 'closed_by_name' => $users[$n->closed_by] ?? null,
            'inspection' => $n->inspection_id ? DB::table('inspections')->where('id', $n->inspection_id)->first(['id', 'title', 'inspection_date', 'result', 'score']) : null,
            'overdue' => $open && $n->due_date && substr((string) $n->due_date, 0, 10) < now()->toDateString(),
            'actions' => DB::table('corrective_actions')->whereNull('deleted_at')->where('ncr_id', $id)->orderBy('id')->get()->map(fn ($a) => (array) $a + ['assignee' => $users[$a->assigned_to] ?? null, 'overdue' => $a->status !== 'completed' && $a->due_date && substr((string) $a->due_date, 0, 10) < now()->toDateString()]),
            'activity' => DB::table('quality_activity as a')->leftJoin('users as u', 'u.id', '=', 'a.user_id')->where('a.entity_type', 'ncr')->where('a.entity_id', $id)->orderBy('a.id')->get(['a.action', 'a.remarks', 'a.created_at as at', 'u.name as user']),
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        $d = $request->validate([
            'project_id' => 'required|exists:projects,id', 'title' => 'required|string|max:200', 'description' => 'required|string|max:3000', 'category' => 'required|in:workmanship,material,design,documentation,safety,other',
            'severity' => 'required|in:minor,major,critical', 'location' => 'nullable|string|max:200', 'assigned_to' => 'nullable|exists:users,id', 'due_date' => 'nullable|date', 'inspection_id' => 'nullable|exists:inspections,id',
        ]);
        $id = DB::table('ncrs')->insertGetId($d + ['ncr_no' => Qms::nextNcrNo(), 'status' => 'open', 'raised_by' => $request->user()->id,
            'due_date' => $d['due_date'] ?? now()->addDays($d['severity'] === 'critical' ? 3 : ($d['severity'] === 'major' ? 7 : 14))->toDateString(), 'created_at' => now(), 'updated_at' => now()]);
        Qms::log('ncr', $id, $request->user()->id, 'raised', $d['title']);
        Qms::notify($d['assigned_to'] ?? null, 'NCR assigned: '.$d['title'], ucfirst($d['severity']).' · due '.($d['due_date'] ?? 'soon'), $id, $d['severity'] === 'critical' ? 'high' : 'normal', $request->user()->id);

        return response()->json(['data' => ['id' => $id]], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $n = $this->find($id);
        abort_if($n->status === 'closed', 422, 'A closed NCR cannot be edited — reopen it first.');
        $d = $request->validate([
            'title' => 'sometimes|string|max:200', 'description' => 'sometimes|string|max:3000', 'category' => 'sometimes|in:workmanship,material,design,documentation,safety,other', 'severity' => 'sometimes|in:minor,major,critical',
            'location' => 'nullable|string|max:200', 'assigned_to' => 'nullable|exists:users,id', 'due_date' => 'nullable|date', 'root_cause' => 'nullable|string|max:3000', 'preventive_action' => 'nullable|string|max:3000',
        ]);
        DB::table('ncrs')->where('id', $id)->update($d + ['updated_at' => now()]);
        if (array_key_exists('assigned_to', $d) && (int) $d['assigned_to'] !== (int) $n->assigned_to) {
            Qms::log('ncr', $id, $request->user()->id, 'assigned', DB::table('users')->where('id', $d['assigned_to'])->value('name'));
            Qms::notify($d['assigned_to'], "NCR assigned: {$n->title}", 'You are now responsible for this NCR.', $id, 'normal', $request->user()->id);
        }
        if (isset($d['root_cause']) && $d['root_cause'] !== $n->root_cause) { Qms::log('ncr', $id, $request->user()->id, 'root_cause', mb_substr($d['root_cause'], 0, 200)); }

        return response()->json(['data' => ['id' => $id]]);
    }

    /** Status flow: open → in_progress → pending_verification → closed (and back / reopen with a reason). */
    public function transition(Request $request, int $id): JsonResponse
    {
        $n = $this->find($id);
        $d = $request->validate(['to' => 'required|in:in_progress,pending_verification,closed,open', 'remarks' => 'nullable|string|max:2000']);
        $to = $d['to'];
        $allowed = ['open' => ['in_progress'], 'in_progress' => ['pending_verification'], 'pending_verification' => ['closed', 'in_progress'], 'closed' => ['open']];
        if (! in_array($to, $allowed[$n->status] ?? [], true)) {
            throw ValidationException::withMessages(['to' => "An NCR that is “{$n->status}” cannot move to “{$to}”."]);
        }
        if (in_array($to, ['closed', 'open'], true) || ($to === 'in_progress' && $n->status === 'pending_verification')) {
            if (trim((string) ($d['remarks'] ?? '')) === '') { throw ValidationException::withMessages(['remarks' => 'A remark is required for this step.']); }
        }
        if ($to === 'pending_verification') {
            $total = DB::table('corrective_actions')->whereNull('deleted_at')->where('ncr_id', $id)->count();
            $pending = DB::table('corrective_actions')->whereNull('deleted_at')->where('ncr_id', $id)->where('status', '!=', 'completed')->count();
            if ($total === 0) { throw ValidationException::withMessages(['to' => 'Add at least one corrective action before sending for verification.']); }
            if ($pending > 0) { throw ValidationException::withMessages(['to' => "{$pending} action(s) are still open."]); }
            if (trim((string) $n->root_cause) === '' && in_array($n->severity, ['major', 'critical'], true)) { throw ValidationException::withMessages(['to' => 'Record the root cause for a major / critical NCR first.']); }
        }

        $upd = ['status' => $to, 'updated_at' => now()];
        if ($to === 'closed') { $upd += ['closed_at' => now(), 'closed_by' => $request->user()->id, 'closure_remarks' => $d['remarks']]; }
        if ($to === 'open') { $upd += ['closed_at' => null, 'closed_by' => null]; }
        DB::table('ncrs')->where('id', $id)->update($upd);
        Qms::log('ncr', $id, $request->user()->id, ['in_progress' => $n->status === 'pending_verification' ? 'returned' : 'started', 'pending_verification' => 'sent_for_verification', 'closed' => 'closed', 'open' => 'reopened'][$to], $d['remarks'] ?? null);
        if ($to === 'closed') { Qms::notify($n->raised_by, "NCR closed: {$n->title}", $d['remarks'] ?? '', $id, 'normal', $request->user()->id); }
        if ($to === 'pending_verification') { Qms::notify($n->raised_by, "NCR ready to verify: {$n->title}", 'All actions are done — please verify and close.', $id, 'normal', $request->user()->id); }

        return response()->json(['data' => ['status' => $to]]);
    }

    public function addAction(Request $request, int $id): JsonResponse
    {
        $n = $this->find($id);
        abort_if($n->status === 'closed', 422, 'Reopen the NCR to add actions.');
        $d = $request->validate(['action_description' => 'required|string|max:2000', 'type' => 'sometimes|in:corrective,preventive', 'assigned_to' => 'nullable|exists:users,id', 'due_date' => 'nullable|date']);
        $aid = DB::table('corrective_actions')->insertGetId($d + ['ncr_id' => $id, 'type' => $d['type'] ?? 'corrective', 'status' => 'pending', 'created_at' => now(), 'updated_at' => now()]);
        if ($n->status === 'open') { DB::table('ncrs')->where('id', $id)->update(['status' => 'in_progress', 'updated_at' => now()]); }
        Qms::log('ncr', $id, $request->user()->id, ($d['type'] ?? 'corrective').'_action_added', $d['action_description']);
        Qms::notify($d['assigned_to'] ?? null, "Action assigned on {$n->ncr_no}", $d['action_description'], $id, 'normal', $request->user()->id);

        return response()->json(['data' => ['id' => $aid]], 201);
    }

    public function completeAction(Request $request, int $actionId): JsonResponse
    {
        $a = DB::table('corrective_actions')->whereNull('deleted_at')->find($actionId) ?? abort(404);
        $d = $request->validate(['remarks' => 'nullable|string|max:1000']);
        DB::table('corrective_actions')->where('id', $actionId)->update(['status' => 'completed', 'completed_at' => now(), 'completion_remarks' => $d['remarks'] ?? null, 'updated_at' => now()]);
        Qms::log('ncr', (int) $a->ncr_id, $request->user()->id, 'action_completed', $a->action_description);

        $pending = DB::table('corrective_actions')->whereNull('deleted_at')->where('ncr_id', $a->ncr_id)->where('status', '!=', 'completed')->count();
        $n = DB::table('ncrs')->find($a->ncr_id);
        if ($pending === 0 && $n) { Qms::notify($n->raised_by, "All actions done on {$n->ncr_no}", 'Add the root cause if missing and send it for verification.', (int) $n->id, 'normal', $request->user()->id); }

        return response()->json(['data' => ['all_done' => $pending === 0]]);
    }

    public function deleteAction(int $actionId): JsonResponse
    {
        DB::table('corrective_actions')->where('id', $actionId)->update(['deleted_at' => now()]);

        return response()->json(['message' => 'Action removed.']);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $n = $this->find($id);
        abort_unless($n->status === 'open' && (int) $n->raised_by === $request->user()->id || \App\Modules\Company\HR\Support\Hr::isAdmin($request->user()), 403, 'Only the person who raised an unstarted NCR, or an admin, can delete it.');
        DB::table('ncrs')->where('id', $id)->update(['deleted_at' => now()]);

        return response()->json(['message' => 'NCR deleted.']);
    }

    private function find(int $id): object
    {
        return DB::table('ncrs')->whereNull('deleted_at')->find($id) ?? abort(404);
    }
}
