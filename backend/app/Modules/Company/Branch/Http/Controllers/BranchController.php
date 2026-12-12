<?php

declare(strict_types=1);

namespace App\Modules\Company\Branch\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Branch\Support\BranchMetrics;
use App\Modules\Company\HR\Support\Hr;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Branch master data, hierarchy, branch users and assigning records to branches. */
final class BranchController extends Controller
{
    public const ASSIGNABLE = ['project' => 'projects', 'employee' => 'employees', 'lead' => 'leads', 'warehouse' => 'warehouses', 'equipment' => 'equipment_assets'];

    public function index(Request $request): JsonResponse
    {
        $u = $request->user();
        $admin = Hr::isAdmin($u);
        $mine = DB::table('user_branches')->where('user_id', $u->id)->pluck('branch_id')->all();
        $rows = DB::table('branches as b')->whereNull('b.deleted_at')->leftJoin('users as h', 'h.id', '=', 'b.head_user_id')
            ->when(! $admin, fn ($q) => $q->whereIn('b.id', $mine ?: [0]))->orderByDesc('b.is_head_office')->orderBy('b.name')->get(['b.*', 'h.name as head_name']);
        $count = fn (string $t, string $col = 'branch_id') => DB::table($t)->when(\Illuminate\Support\Facades\Schema::hasColumn($t, 'deleted_at'), fn ($q) => $q->whereNull('deleted_at'))->groupBy($col)->selectRaw("{$col} k, COUNT(*) c")->pluck('c', 'k');
        $proj = $count('projects'); $emp = DB::table('employees')->whereNull('deleted_at')->where('status', 'active')->groupBy('branch_id')->selectRaw('branch_id k, COUNT(*) c')->pluck('c', 'k');
        $usr = DB::table('user_branches')->groupBy('branch_id')->selectRaw('branch_id k, COUNT(*) c')->pluck('c', 'k');
        $kids = DB::table('branches')->whereNull('deleted_at')->whereNotNull('parent_id')->groupBy('parent_id')->selectRaw('parent_id k, COUNT(*) c')->pluck('c', 'k');

        return response()->json(['data' => $rows->map(fn ($b) => (array) $b + ['projects' => (int) ($proj[$b->id] ?? 0), 'employees' => (int) ($emp[$b->id] ?? 0), 'users' => (int) ($usr[$b->id] ?? 0), 'children' => (int) ($kids[$b->id] ?? 0)])->values(),
            'unassigned' => $admin ? collect(self::ASSIGNABLE)->map(fn ($t) => DB::table($t)->when(\Illuminate\Support\Facades\Schema::hasColumn($t, 'deleted_at'), fn ($q) => $q->whereNull('deleted_at'))->whereNull('branch_id')->count()) : null]);
    }

    /** Branches the signed-in user belongs to (for a branch switcher). */
    public function mine(Request $request): JsonResponse
    {
        return response()->json(['data' => DB::table('user_branches as ub')->join('branches as b', 'b.id', '=', 'ub.branch_id')->whereNull('b.deleted_at')->where('ub.user_id', $request->user()->id)->get(['b.id', 'b.code', 'b.name', 'b.type', 'ub.is_default'])]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $b = DB::table('branches')->whereNull('deleted_at')->find($id) ?? abort(404);
        $this->authorizeView($request, $id);
        $ids = BranchMetrics::descendantIds($id);
        $year = Carbon::now()->startOfYear();
        $own = BranchMetrics::collect($year->toDateString(), now()->toDateString())[$id] ?? BranchMetrics::blank();
        $ytd = BranchMetrics::sum(collect(BranchMetrics::collect($year->toDateString(), now()->toDateString()))->only($ids)->all());
        $users = DB::table('user_branches as ub')->join('users as u', 'u.id', '=', 'ub.user_id')->where('ub.branch_id', $id)->get(['u.id', 'u.name', 'u.email', 'ub.is_default']);
        $names = DB::table('users')->pluck('name', 'id');

        $projects = DB::table('projects as p')->whereNull('p.deleted_at')->where('p.branch_id', $id)->get(['p.id', 'p.project_code', 'p.name', 'p.status'])->map(function ($p) {
            $inv = (float) DB::table('invoices')->whereNull('deleted_at')->where('project_id', $p->id)->where('status', '!=', 'draft')->sum('amount');
            $exp = (float) DB::table('expenses')->whereNull('deleted_at')->where('project_id', $p->id)->where('status', 'approved')->sum('amount');

            return (array) $p + ['invoiced' => $inv, 'expenses' => $exp, 'profit' => $inv - $exp, 'margin_pct' => $inv > 0 ? round(($inv - $exp) / $inv * 100, 1) : null];
        });

        return response()->json(['data' => (array) $b + [
            'head_name' => $names[$b->head_user_id] ?? null, 'parent' => $b->parent_id ? DB::table('branches')->where('id', $b->parent_id)->value('name') : null,
            'children' => DB::table('branches')->whereNull('deleted_at')->where('parent_id', $id)->get(['id', 'code', 'name', 'type']),
            'users' => $users, 'projects' => $projects, 'ytd' => $own, 'ytd_with_children' => $ytd,
            'target_progress' => ['revenue' => $b->annual_revenue_target ? round($ytd['invoiced'] / (float) $b->annual_revenue_target * 100, 1) : null, 'profit' => $b->annual_profit_target ? round($ytd['profit'] / (float) $b->annual_profit_target * 100, 1) : null],
            'monthly' => BranchMetrics::monthly($id, Carbon::now()->startOfMonth()->subMonths(11), 12, true),
            'expense_by_category' => DB::table('expenses as e')->whereNull('e.deleted_at')->where('e.status', 'approved')->join('projects as p', 'p.id', '=', 'e.project_id')->whereIn('p.branch_id', $ids)->whereDate('e.expense_date', '>=', $year)
                ->groupBy('e.category')->selectRaw('e.category, SUM(e.amount) total')->orderByDesc('total')->get(),
            'employees_by_department' => DB::table('employees as e')->whereNull('e.deleted_at')->where('e.status', 'active')->where('e.branch_id', $id)->leftJoin('hr_departments as d', 'd.id', '=', 'e.department_id')->groupBy('d.name')->selectRaw('COALESCE(d.name,"Unassigned") name, COUNT(*) value')->get(),
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->admin($request);
        $d = $this->validated($request, null);
        $id = DB::table('branches')->insertGetId($d + ['created_at' => now(), 'updated_at' => now()]);

        return response()->json(['data' => DB::table('branches')->find($id)], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $this->admin($request);
        DB::table('branches')->whereNull('deleted_at')->find($id) ?? abort(404);
        $d = $this->validated($request, $id);
        DB::table('branches')->where('id', $id)->update($d + ['updated_at' => now()]);

        return response()->json(['data' => DB::table('branches')->find($id)]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->admin($request);
        $b = DB::table('branches')->whereNull('deleted_at')->find($id) ?? abort(404);
        abort_if($b->is_head_office, 422, 'The head office cannot be deleted.');
        $blockers = [];
        foreach (self::ASSIGNABLE as $label => $t) {
            $n = DB::table($t)->when(\Illuminate\Support\Facades\Schema::hasColumn($t, 'deleted_at'), fn ($q) => $q->whereNull('deleted_at'))->where('branch_id', $id)->count();
            if ($n) { $blockers[] = "{$n} {$label}(s)"; }
        }
        if (DB::table('branches')->whereNull('deleted_at')->where('parent_id', $id)->exists()) { $blockers[] = 'child branches'; }
        if ($blockers) { throw ValidationException::withMessages(['branch' => 'Move these elsewhere first: '.implode(', ', $blockers).'.']); }
        DB::table('branches')->where('id', $id)->update(['deleted_at' => now(), 'status' => 'inactive']);
        DB::table('user_branches')->where('branch_id', $id)->delete();

        return response()->json(['message' => 'Branch deleted.']);
    }

    /* ----------------------------------------------------------------- users */

    public function addUser(Request $request, int $id): JsonResponse
    {
        $this->admin($request);
        DB::table('branches')->whereNull('deleted_at')->find($id) ?? abort(404);
        $d = $request->validate(['user_ids' => 'required|array|min:1', 'user_ids.*' => 'exists:users,id', 'is_default' => 'sometimes|boolean']);
        foreach ($d['user_ids'] as $uid) {
            $default = ! empty($d['is_default']) || ! DB::table('user_branches')->where('user_id', $uid)->exists();
            if ($default) { DB::table('user_branches')->where('user_id', $uid)->update(['is_default' => false]); }
            DB::table('user_branches')->updateOrInsert(['user_id' => $uid, 'branch_id' => $id], ['is_default' => $default, 'updated_at' => now(), 'created_at' => now()]);
        }

        return response()->json(['data' => ['added' => count($d['user_ids'])]], 201);
    }

    public function removeUser(Request $request, int $id, int $userId): JsonResponse
    {
        $this->admin($request);
        DB::table('user_branches')->where('branch_id', $id)->where('user_id', $userId)->delete();
        if (! DB::table('user_branches')->where('user_id', $userId)->where('is_default', true)->exists()) {
            DB::table('user_branches')->where('user_id', $userId)->orderBy('id')->limit(1)->update(['is_default' => true]);
        }

        return response()->json(['message' => 'User removed from branch.']);
    }

    public function setDefault(Request $request, int $id, int $userId): JsonResponse
    {
        $this->admin($request);
        abort_unless(DB::table('user_branches')->where('branch_id', $id)->where('user_id', $userId)->exists(), 404);
        DB::table('user_branches')->where('user_id', $userId)->update(['is_default' => false]);
        DB::table('user_branches')->where('user_id', $userId)->where('branch_id', $id)->update(['is_default' => true]);

        return response()->json(['message' => 'Default branch set.']);
    }

    public function allUsers(Request $request): JsonResponse
    {
        $this->admin($request);
        $links = DB::table('user_branches as ub')->join('branches as b', 'b.id', '=', 'ub.branch_id')->get(['ub.user_id', 'b.name', 'ub.is_default'])->groupBy('user_id');

        return response()->json(['data' => DB::table('users')->orderBy('name')->get(['id', 'name', 'email'])->map(fn ($u) => (array) $u + ['branches' => ($links[$u->id] ?? collect())->map(fn ($l) => $l->name.($l->is_default ? ' ★' : ''))->values()])]);
    }

    /* ------------------------------------------------------------ assignment */

    /** Records of one type with their current branch, for the bulk-assign screen. */
    public function assignable(Request $request): JsonResponse
    {
        $this->admin($request);
        $entity = (string) $request->query('entity');
        $table = self::ASSIGNABLE[$entity] ?? abort(422, 'Unknown entity.');
        $label = ['project' => "CONCAT(t.project_code,' — ',t.name)", 'employee' => "CONCAT(t.employee_code,' — ',t.name)", 'lead' => "CONCAT(t.lead_code,' — ',t.name)", 'warehouse' => "CONCAT(t.code,' — ',t.name)", 'equipment' => "CONCAT(t.code,' — ',t.name)"][$entity];
        $rows = DB::table("{$table} as t")->when(\Illuminate\Support\Facades\Schema::hasColumn($table, 'deleted_at'), fn ($q) => $q->whereNull('t.deleted_at'))->leftJoin('branches as b', 'b.id', '=', 't.branch_id')
            ->when($request->query('branch_id') === 'none', fn ($q) => $q->whereNull('t.branch_id'), fn ($q) => $q->when($request->query('branch_id'), fn ($w, $v) => $w->where('t.branch_id', $v)))
            ->when($request->query('search'), fn ($q, $s) => $q->whereRaw("{$label} LIKE ?", ["%{$s}%"]))->orderBy('t.id', 'desc')->limit(300)->selectRaw("t.id, {$label} as label, t.branch_id, b.name as branch")->get();

        return response()->json(['data' => $rows]);
    }

    public function assign(Request $request): JsonResponse
    {
        $this->admin($request);
        $d = $request->validate(['entity' => 'required|in:'.implode(',', array_keys(self::ASSIGNABLE)), 'ids' => 'required|array|min:1|max:500', 'ids.*' => 'integer', 'branch_id' => 'nullable|exists:branches,id']);
        $n = DB::table(self::ASSIGNABLE[$d['entity']])->whereIn('id', $d['ids'])->update(['branch_id' => $d['branch_id'] ?? null]);

        return response()->json(['data' => ['updated' => $n]]);
    }

    /* --------------------------------------------------------------- helpers */

    private function validated(Request $request, ?int $id): array
    {
        $req = $id ? 'sometimes' : 'required';
        $d = $request->validate([
            'code' => [$req, 'string', 'max:20', Rule::unique('branches', 'code')->ignore($id)], 'name' => "$req|string|max:150", 'type' => 'sometimes|in:head_office,regional,branch,site_office',
            'parent_id' => 'nullable|exists:branches,id', 'region' => 'nullable|string|max:80', 'address' => 'nullable|string|max:255', 'city' => 'nullable|string|max:100', 'state' => 'nullable|string|max:100',
            'gstin' => ['nullable', 'regex:'.\App\Support\Formats::GSTIN], 'phone' => ['nullable', 'regex:'.\App\Support\Formats::PHONE], 'email' => 'nullable|email|max:150', 'head_user_id' => 'nullable|exists:users,id', 'status' => 'sometimes|in:active,inactive',
            'annual_revenue_target' => 'nullable|numeric|min:0', 'annual_profit_target' => 'nullable|numeric',
        ]);
        if (isset($d['code'])) { $d['code'] = strtoupper($d['code']); }
        if ($id && ! empty($d['parent_id'])) {
            if (in_array((int) $d['parent_id'], BranchMetrics::descendantIds($id), true)) { throw ValidationException::withMessages(['parent_id' => 'A branch cannot sit under itself or one of its own sub-branches.']); }
        }
        if (($d['type'] ?? null) === 'head_office') {
            if (DB::table('branches')->whereNull('deleted_at')->where('is_head_office', true)->when($id, fn ($q) => $q->where('id', '!=', $id))->exists()) { throw ValidationException::withMessages(['type' => 'There is already a head office.']); }
            $d['is_head_office'] = true;
        } elseif (array_key_exists('type', $d)) { $d['is_head_office'] = false; }

        return $d;
    }

    private function admin(Request $request): void
    {
        abort_unless(Hr::isAdmin($request->user()), 403, 'Only Super Admin, CEO or HR Manager can manage branches.');
    }

    private function authorizeView(Request $request, int $id): void
    {
        abort_unless(Hr::isAdmin($request->user()) || DB::table('user_branches')->where('user_id', $request->user()->id)->where('branch_id', $id)->exists(), 403, 'You are not assigned to this branch.');
    }
}
