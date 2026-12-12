<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ApprovalWorkflow\Support\ApprovalEngine as Engine;
use App\Modules\Company\HR\Support\Hr;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Workflow definitions — admin only (Super Admin / CEO / HR Manager). */
final class WorkflowAdminController extends Controller
{
    public function meta(Request $request): JsonResponse
    {
        return response()->json(['data' => [
            'types' => collect(Engine::TYPES)->map(fn ($label, $id) => ['id' => $id, 'label' => $label])->values(),
            'roles' => DB::table('roles')->orderBy('name')->get(['id', 'name']),
            'users' => DB::table('users')->orderBy('name')->get(['id', 'name', 'email']),
            'projects' => DB::table('projects')->whereNull('deleted_at')->orderBy('name')->get(['id', 'name', 'project_code']),
            'departments' => DB::table('hr_departments')->whereNull('deleted_at')->orderBy('name')->get(['id', 'name']),
        ]]);
    }

    public function index(Request $request): JsonResponse
    {
        $this->admin($request);
        $roles = DB::table('roles')->pluck('name', 'id');
        $users = DB::table('users')->pluck('name', 'id');
        $levels = DB::table('approval_levels')->whereNull('deleted_at')->orderBy('sequence')->get()->groupBy('workflow_id');
        $open = DB::table('approval_requests')->whereNull('deleted_at')->whereIn('status', ['pending', 'escalated'])->groupBy('workflow_id')->selectRaw('workflow_id, COUNT(*) c')->pluck('c', 'workflow_id');
        $proj = DB::table('projects')->pluck('name', 'id');
        $dept = DB::table('hr_departments')->pluck('name', 'id');

        return response()->json(['data' => DB::table('approval_workflows')->whereNull('deleted_at')->orderBy('reference_type')->orderByDesc('priority')->get()->map(fn ($w) => (array) $w + [
            'type_label' => Engine::TYPES[$w->reference_type] ?? $w->module_name, 'project' => $proj[$w->project_id] ?? null, 'department' => $dept[$w->department_id] ?? null, 'open_requests' => (int) ($open[$w->id] ?? 0),
            'levels' => ($levels[$w->id] ?? collect())->map(fn ($l) => (array) $l + ['approver_label' => $l->approver_type === 'user' ? ($users[$l->approver_user_id] ?? 'User') : ($l->approver_type === 'manager' ? "Requester's manager" : ($roles[$l->approver_role_id] ?? 'Role')), 'escalate_label' => $roles[$l->escalate_to_role_id] ?? null])->values(),
        ])->values()]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->admin($request);

        return response()->json(['data' => ['id' => $this->save($request, null)]], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $this->admin($request);
        DB::table('approval_workflows')->whereNull('deleted_at')->where('id', $id)->first() ?? abort(404);
        $this->save($request, $id);

        return response()->json(['data' => ['id' => $id]]);
    }

    public function toggle(Request $request, int $id): JsonResponse
    {
        $this->admin($request);
        $w = DB::table('approval_workflows')->whereNull('deleted_at')->where('id', $id)->first() ?? abort(404);
        DB::table('approval_workflows')->where('id', $id)->update(['is_active' => ! $w->is_active, 'updated_at' => now()]);

        return response()->json(['data' => ['is_active' => ! $w->is_active]]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->admin($request);
        if (DB::table('approval_requests')->whereNull('deleted_at')->where('workflow_id', $id)->whereIn('status', ['pending', 'escalated'])->exists()) {
            throw ValidationException::withMessages(['workflow' => 'Requests are still pending on this workflow. Deactivate it instead, or wait until they finish.']);
        }
        DB::table('approval_workflows')->where('id', $id)->update(['deleted_at' => now()]);

        return response()->json(['message' => 'Workflow deleted.']);
    }

    private function save(Request $request, ?int $id): int
    {
        $d = $request->validate([
            'name' => 'required|string|max:150', 'description' => 'nullable|string|max:500', 'reference_type' => 'required|in:'.implode(',', array_keys(Engine::TYPES)),
            'min_amount' => 'nullable|numeric|min:0', 'max_amount' => 'nullable|numeric|min:0', 'project_id' => 'nullable|exists:projects,id', 'department_id' => 'nullable|exists:hr_departments,id',
            'priority' => 'nullable|integer|min:0|max:1000', 'is_active' => 'sometimes|boolean',
            'levels' => 'required|array|min:1|max:8',
            'levels.*.name' => 'nullable|string|max:120', 'levels.*.approver_type' => 'required|in:role,user,manager',
            'levels.*.approver_role_id' => 'nullable|exists:roles,id', 'levels.*.approver_user_id' => 'nullable|exists:users,id', 'levels.*.escalate_to_role_id' => 'nullable|exists:roles,id',
            'levels.*.escalation_hours' => 'nullable|integer|min:1|max:720', 'levels.*.reminder_hours' => 'nullable|integer|min:1|max:240',
        ]);
        if (isset($d['min_amount'], $d['max_amount']) && (float) $d['min_amount'] > (float) $d['max_amount']) {
            throw ValidationException::withMessages(['min_amount' => 'Minimum amount cannot be above the maximum.']);
        }
        foreach ($d['levels'] as $i => $l) {
            $n = $i + 1;
            if ($l['approver_type'] === 'role' && empty($l['approver_role_id'])) { throw ValidationException::withMessages(['levels' => "Level {$n}: choose a role."]); }
            if ($l['approver_type'] === 'user' && empty($l['approver_user_id'])) { throw ValidationException::withMessages(['levels' => "Level {$n}: choose a user."]); }
        }

        return DB::transaction(function () use ($d, $id) {
            $row = ['module_name' => $d['reference_type'], 'reference_type' => $d['reference_type'], 'name' => $d['name'], 'description' => $d['description'] ?? null, 'levels_count' => count($d['levels']),
                'min_amount' => $d['min_amount'] ?? null, 'max_amount' => $d['max_amount'] ?? null, 'project_id' => $d['project_id'] ?? null, 'department_id' => $d['department_id'] ?? null,
                'priority' => $d['priority'] ?? 0, 'is_active' => $d['is_active'] ?? true, 'updated_at' => now()];
            if ($id) {
                DB::table('approval_workflows')->where('id', $id)->update($row);
                // levels already referenced by past actions are kept (soft-deleted) so history stays readable
                DB::table('approval_levels')->where('workflow_id', $id)->update(['deleted_at' => now(), 'sequence' => DB::raw('sequence + 1000')]);
            } else {
                $id = DB::table('approval_workflows')->insertGetId($row + ['created_at' => now()]);
            }
            foreach ($d['levels'] as $i => $l) {
                DB::table('approval_levels')->insert([
                    'workflow_id' => $id, 'sequence' => $i + 1, 'name' => $l['name'] ?? null, 'approver_type' => $l['approver_type'],
                    'approver_role_id' => $l['approver_type'] === 'role' ? $l['approver_role_id'] : ($l['approver_role_id'] ?? null), 'approver_user_id' => $l['approver_type'] === 'user' ? $l['approver_user_id'] : null,
                    'escalate_to_role_id' => $l['escalate_to_role_id'] ?? null, 'escalation_hours' => $l['escalation_hours'] ?? 24, 'reminder_hours' => $l['reminder_hours'] ?? 12,
                    'created_at' => now(), 'updated_at' => now(),
                ]);
            }

            return $id;
        });
    }

    private function admin(Request $request): void
    {
        abort_unless(Hr::isAdmin($request->user()), 403, 'Only Super Admin, CEO or HR Manager can configure workflows.');
    }
}
