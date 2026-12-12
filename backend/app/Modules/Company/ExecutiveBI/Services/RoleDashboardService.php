<?php

declare(strict_types=1);

namespace App\Modules\Company\ExecutiveBI\Services;

use App\Models\User;
use App\Modules\Company\HR\Support\Hr;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/** Site Engineer and Project Manager dashboards (each scoped to the projects the user works on / manages). */
final class RoleDashboardService
{
    /* ============================================================ Site engineer */

    public function siteEngineer(User $user, ?int $projectId): array
    {
        [$projects, $scoped] = $this->myProjects($user);
        $pid = $projectId && $projects->contains('id', $projectId) ? $projectId : ($projects->first()->id ?? null);
        $project = $projects->firstWhere('id', $pid);
        $today = now()->toDateString();
        $emp = Hr::employeeFor($user);
        $att = $emp ? DB::table('hr_attendance')->where('employee_id', $emp->id)->where('date', $today)->first() : null;

        $out = [
            'user' => ['id' => $user->id, 'name' => $user->name], 'scoped' => $scoped,
            'projects' => $projects->values(), 'project' => $project,
            'attendance' => ['linked' => (bool) $emp, 'check_in_at' => $att->check_in_at ?? null, 'check_out_at' => $att->check_out_at ?? null, 'is_late' => (bool) ($att->is_late ?? false), 'in_geofence' => $att->check_in_in_geofence ?? null],
        ];
        if (! $pid) {
            return $out + ['kpis' => null];
        }

        $myTasks = DB::table('tasks')->whereNull('deleted_at')->where('project_id', $pid)->where('assigned_to', $user->id)->whereIn('status', ['open', 'in_progress']);
        $dprToday = DB::table('daily_progress_reports')->whereNull('deleted_at')->where('project_id', $pid)->whereDate('report_date', $today)->first();
        $labourToday = DB::table('attendance')->whereNull('deleted_at')->where('project_id', $pid)->whereDate('date', $today);

        $lowStock = DB::table('site_inventory as s')->whereNull('s.deleted_at')->join('material_master as m', 'm.id', '=', 's.material_id')
            ->where('s.project_id', $pid)->whereColumn('s.quantity_on_hand', '<=', 'm.reorder_level')->where('m.reorder_level', '>', 0)
            ->orderByRaw('s.quantity_on_hand / m.reorder_level')->limit(8)->get(['m.name', 'm.unit', 's.quantity_on_hand', 'm.reorder_level']);

        $progress = DB::table('progress_updates as pu')->joinSub(DB::table('progress_updates')->selectRaw('MAX(id) mid')->groupBy('activity_id'), 'm', 'm.mid', '=', 'pu.id')->where('pu.project_id', $pid)->avg('pu.percent_complete');

        return $out + [
            'kpis' => [
                'my_open_tasks' => (clone $myTasks)->count(),
                'my_overdue_tasks' => (clone $myTasks)->whereDate('due_date', '<', $today)->count(),
                'open_issues' => DB::table('issues')->whereNull('deleted_at')->where('project_id', $pid)->whereIn('status', ['open', 'in_progress'])->count(),
                'dpr_submitted_today' => (bool) $dprToday,
                'labour_present_today' => (clone $labourToday)->whereIn('status', ['present', 'half_day'])->count(),
                'pending_material_requests' => DB::table('material_requests')->whereNull('deleted_at')->where('project_id', $pid)->where('requested_by', $user->id)->where('status', 'pending')->count(),
                'low_stock_items' => $lowStock->count(),
                'progress_pct' => $progress !== null ? round((float) $progress, 1) : null,
                'open_incidents' => DB::table('safety_incidents')->whereNull('deleted_at')->where('project_id', $pid)->whereNull('closed_at')->count(),
            ],
            'my_tasks' => (clone $myTasks)->orderByRaw('due_date IS NULL, due_date')->limit(10)->get(['id', 'title', 'due_date', 'status'])
                ->map(fn ($t) => (array) $t + ['overdue' => $t->due_date && $t->due_date < $today])->all(),
            'issues' => DB::table('issues')->whereNull('deleted_at')->where('project_id', $pid)->whereIn('status', ['open', 'in_progress'])->orderByDesc('id')->limit(6)->get(['id', 'title', 'severity', 'status']),
            'recent_dprs' => DB::table('daily_progress_reports')->whereNull('deleted_at')->where('project_id', $pid)->orderByDesc('report_date')->limit(6)->get(['id', 'report_date', 'labour_count', 'status', 'progress_summary']),
            'material_requests' => DB::table('material_requests as r')->whereNull('r.deleted_at')->join('material_master as m', 'm.id', '=', 'r.material_id')->where('r.project_id', $pid)->where('r.requested_by', $user->id)
                ->orderByDesc('r.id')->limit(6)->get(['r.id', 'm.name', 'm.unit', 'r.quantity', 'r.status', 'r.required_by_date']),
            'low_stock' => $lowStock,
            'milestones' => DB::table('milestones')->where('project_id', $pid)->whereIn('status', ['pending', 'delayed'])->orderBy('target_date')->limit(5)->get(['id', 'name', 'target_date', 'status'])
                ->map(fn ($m) => (array) $m + ['overdue' => $m->target_date && $m->target_date < $today])->all(),
            'labour_trend' => collect(range(6, 0))->map(function ($i) use ($pid) {
                $d = now()->subDays($i)->toDateString();

                return ['date' => $d, 'present' => DB::table('attendance')->whereNull('deleted_at')->where('project_id', $pid)->whereDate('date', $d)->whereIn('status', ['present', 'half_day'])->count()];
            })->values(),
            'equipment_today' => DB::table('equipment_usage_logs as u')->join('equipment_assets as e', 'e.id', '=', 'u.equipment_id')->where('u.project_id', $pid)->whereDate('u.log_date', $today)->get(['e.name', 'e.code', 'u.operator_name', 'u.start_meter', 'u.end_meter']),
        ];
    }

    /* =========================================================== Project manager */

    public function projectManager(User $user, ?int $projectId): array
    {
        $isAdmin = Hr::isAdmin($user);
        $q = DB::table('projects')->whereNull('deleted_at')->whereIn('status', ['planning', 'active', 'on_hold']);
        if (! $isAdmin) {
            $q->whereIn('id', Hr::managedProjectIds($user) ?: [0]);
        }
        $projects = $q->orderBy('name')->get(['id', 'project_code', 'name', 'status', 'start_date', 'end_date']);
        $allIds = $projects->pluck('id')->all();
        $ids = $projectId && in_array($projectId, $allIds, true) ? [$projectId] : $allIds;
        $today = now()->toDateString();
        $in = fn ($b, string $col = 'project_id') => $b->whereIn($col, $ids ?: [0]);

        $budget = $in(DB::table('budgets')->whereNull('deleted_at'))->groupBy('project_id')->selectRaw('project_id, SUM(total_budget) v')->pluck('v', 'project_id');
        $spent = $in(DB::table('expenses')->whereNull('deleted_at')->where('status', 'approved'))->groupBy('project_id')->selectRaw('project_id, SUM(amount) v')->pluck('v', 'project_id');
        $delay = $in(DB::table('delays'))->groupBy('project_id')->selectRaw('project_id, SUM(delay_days) v')->pluck('v', 'project_id');
        $issues = $in(DB::table('issues')->whereNull('deleted_at')->whereIn('status', ['open', 'in_progress']))->groupBy('project_id')->selectRaw('project_id, COUNT(*) v')->pluck('v', 'project_id');
        $overdue = $in(DB::table('tasks')->whereNull('deleted_at')->whereIn('status', ['open', 'in_progress'])->whereDate('due_date', '<', $today))->groupBy('project_id')->selectRaw('project_id, COUNT(*) v')->pluck('v', 'project_id');
        $progress = DB::table('progress_updates as pu')->joinSub(DB::table('progress_updates')->selectRaw('MAX(id) mid')->groupBy('activity_id'), 'm', 'm.mid', '=', 'pu.id')
            ->whereIn('pu.project_id', $ids ?: [0])->groupBy('pu.project_id')->selectRaw('pu.project_id, AVG(pu.percent_complete) v')->pluck('v', 'project_id');
        $onSite = DB::table('hr_attendance')->whereDate('date', $today)->whereNotNull('check_in_at')->whereNull('check_out_at')->whereIn('project_id', $ids ?: [0])->groupBy('project_id')->selectRaw('project_id, COUNT(*) v')->pluck('v', 'project_id');
        $dprToday = $in(DB::table('daily_progress_reports')->whereNull('deleted_at')->whereDate('report_date', $today))->pluck('project_id')->all();

        $table = $projects->whereIn('id', $ids)->map(function ($p) use ($budget, $spent, $delay, $issues, $overdue, $progress, $onSite, $dprToday) {
            $b = (float) ($budget[$p->id] ?? 0);
            $s = (float) ($spent[$p->id] ?? 0);
            $d = (int) ($delay[$p->id] ?? 0);
            $health = ($b > 0 && $s > $b) || $d > 14 ? 'critical' : (($b > 0 && $s > $b * 0.9) || $d > 0 || ($overdue[$p->id] ?? 0) > 3 ? 'warning' : 'good');

            return (array) $p + ['budget' => $b, 'spent' => $s, 'delay_days' => $d, 'open_issues' => (int) ($issues[$p->id] ?? 0), 'overdue_tasks' => (int) ($overdue[$p->id] ?? 0),
                'progress_pct' => isset($progress[$p->id]) ? round((float) $progress[$p->id], 1) : null, 'staff_on_site' => (int) ($onSite[$p->id] ?? 0), 'dpr_today' => in_array($p->id, $dprToday, true), 'health' => $health];
        })->values();

        // ---- approvals waiting on the manager
        $names = $projects->pluck('name', 'id');
        $expenses = $in(DB::table('expenses')->whereNull('deleted_at')->where('status', 'pending'))->orderByDesc('id')->limit(8)->get(['id', 'project_id', 'category', 'amount', 'description', 'expense_date']);
        $mreq = DB::table('material_requests as r')->whereNull('r.deleted_at')->join('material_master as m', 'm.id', '=', 'r.material_id')->whereIn('r.project_id', $ids ?: [0])->where('r.status', 'pending')->orderByDesc('r.id')->limit(8)->get(['r.id', 'r.project_id', 'm.name', 'm.unit', 'r.quantity']);
        $reqs = $in(DB::table('purchase_requisitions')->whereNull('deleted_at')->where('status', 'pending_approval'))->count();
        $bills = DB::table('running_bills as b')->join('work_orders as w', 'w.id', '=', 'b.work_order_id')->join('contractors as c', 'c.id', '=', 'w.contractor_id')->whereIn('w.project_id', $ids ?: [0])->where('b.status', 'submitted')
            ->get(['b.id', 'w.project_id', 'c.name as contractor', 'b.bill_number', 'b.amount_claimed']);
        $emp = Hr::employeeFor($user);
        $teamIds = Hr::visibleEmployeeIds($user);
        $leaves = DB::table('hr_leave_requests as l')->join('employees as e', 'e.id', '=', 'l.employee_id')->join('hr_leave_types as t', 't.id', '=', 'l.leave_type_id')->where('l.status', 'pending')->where('l.employee_id', '!=', $emp->id ?? 0)
            ->when($teamIds !== null, fn ($b) => $b->whereIn('l.employee_id', $teamIds))->orderBy('l.from_date')->limit(8)->get(['l.id', 'e.name as employee', 't.name as leave_type', 'l.from_date', 'l.to_date', 'l.days']);

        // ---- team today
        $teamToday = DB::table('hr_attendance as a')->join('employees as e', 'e.id', '=', 'a.employee_id')->whereDate('a.date', $today)->whereIn('a.project_id', $ids ?: [0])
            ->orderBy('e.name')->get(['e.id', 'e.name', 'a.project_id', 'a.check_in_at', 'a.check_out_at', 'a.is_late', 'a.check_in_in_geofence'])->map(fn ($r) => (array) $r + ['project' => $names[$r->project_id] ?? null]);

        $dprWeek = collect(range(6, 0))->map(function ($i) use ($ids) {
            $d = now()->subDays($i)->toDateString();

            return ['date' => $d, 'submitted' => DB::table('daily_progress_reports')->whereNull('deleted_at')->whereDate('report_date', $d)->whereIn('project_id', $ids ?: [0])->distinct('project_id')->count('project_id')];
        })->values();

        return [
            'user' => ['id' => $user->id, 'name' => $user->name], 'is_admin' => $isAdmin,
            'projects' => $projects->values(), 'filters' => ['project_id' => $projectId],
            'kpis' => [
                'projects' => count($ids), 'staff_on_site' => (int) $onSite->sum(),
                'delay_days' => (int) $delay->sum(), 'open_issues' => (int) $issues->sum(), 'overdue_tasks' => (int) $overdue->sum(),
                'budget' => (float) $budget->sum(), 'spent' => (float) $spent->sum(),
                'pending_approvals' => $expenses->count() + $mreq->count() + $reqs + $bills->count() + $leaves->count(),
                'dprs_missing_today' => max(0, count($ids) - count($dprToday)),
                'open_incidents' => $in(DB::table('safety_incidents')->whereNull('deleted_at')->whereNull('closed_at'))->count(),
                'open_ncrs' => $in(DB::table('ncrs')->whereNull('deleted_at')->whereNotIn('status', ['closed', 'resolved']))->count(),
            ],
            'portfolio' => $table,
            'approvals' => [
                'expenses' => $expenses->map(fn ($e) => (array) $e + ['project' => $names[$e->project_id] ?? null]),
                'material_requests' => $mreq->map(fn ($e) => (array) $e + ['project' => $names[$e->project_id] ?? null]),
                'requisitions' => $reqs,
                'running_bills' => $bills->map(fn ($e) => (array) $e + ['project' => $names[$e->project_id] ?? null]),
                'leave' => $leaves,
            ],
            'team_today' => $teamToday,
            'dpr_week' => $dprWeek,
            'milestones' => DB::table('milestones')->whereIn('project_id', $ids ?: [0])->whereIn('status', ['pending', 'delayed'])->orderBy('target_date')->limit(8)->get(['id', 'project_id', 'name', 'target_date', 'status'])
                ->map(fn ($m) => (array) $m + ['project' => $names[$m->project_id] ?? null, 'overdue' => $m->target_date && $m->target_date < $today]),
            'delay_reasons' => $in(DB::table('delays'))->groupBy('reason')->selectRaw('reason, SUM(delay_days) days')->orderByDesc('days')->limit(6)->get(),
            'spend_by_category' => $in(DB::table('expenses')->whereNull('deleted_at')->where('status', 'approved'))->groupBy('category')->selectRaw('category, SUM(amount) total')->orderByDesc('total')->get(),
            'issues_by_severity' => $in(DB::table('issues')->whereNull('deleted_at')->whereIn('status', ['open', 'in_progress']))->groupBy('severity')->selectRaw('severity, COUNT(*) c')->pluck('c', 'severity'),
            'overdue_by_assignee' => DB::table('tasks as t')->whereNull('t.deleted_at')->leftJoin('users as u', 'u.id', '=', 't.assigned_to')->whereIn('t.project_id', $ids ?: [0])->whereIn('t.status', ['open', 'in_progress'])->whereDate('t.due_date', '<', $today)
                ->groupBy('u.name')->selectRaw('COALESCE(u.name, "Unassigned") as name, COUNT(*) as value')->orderByDesc('value')->limit(6)->get(),
        ];
    }

    /** Projects the user is on (team / managed). Falls back to every live project so a new user still sees something. */
    private function myProjects(User $user): array
    {
        $ids = Hr::managedProjectIds($user);
        $q = DB::table('projects')->whereNull('deleted_at')->whereIn('status', ['planning', 'active', 'on_hold']);
        $scoped = (bool) $ids;
        if ($scoped) {
            $q->whereIn('id', $ids);
        }

        return [$q->orderBy('name')->get(['id', 'project_code', 'name', 'status', 'site_address', 'site_latitude', 'site_longitude', 'geofence_radius_m']), $scoped];
    }
}
