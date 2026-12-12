<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Quality\Support\Qms;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Compliance dashboard, printable report and lookups for the quality screens. */
final class QualityDashboardController extends Controller
{
    public function meta(): JsonResponse
    {
        return response()->json(['data' => [
            'projects' => DB::table('projects')->whereNull('deleted_at')->orderBy('name')->get(['id', 'name', 'project_code']),
            'users' => DB::table('users')->orderBy('name')->get(['id', 'name']),
            'checklists' => DB::table('checklists')->whereNull('deleted_at')->where('is_active', true)->orderBy('name')->get(['id', 'name', 'type']),
        ]]);
    }

    public function dashboard(Request $request): JsonResponse
    {
        $pid = $request->integer('project_id') ?: null;
        $months = max(3, min(24, (int) $request->query('months', 6)));
        $start = Carbon::now()->startOfMonth()->subMonths($months - 1);
        $today = now()->toDateString();

        $insp = fn () => DB::table('inspections')->whereNull('deleted_at')->when($pid, fn ($q) => $q->where('project_id', $pid));
        $ncr = fn () => DB::table('ncrs')->whereNull('deleted_at')->when($pid, fn ($q) => $q->where('project_id', $pid));
        $done = fn () => $insp()->where('status', 'completed')->whereDate('inspection_date', '>=', $start);

        $completed = $done()->count();
        $pass = $done()->where('result', 'pass')->count();
        $openN = $ncr()->whereIn('status', Qms::OPEN);
        $closedTimes = $ncr()->where('status', 'closed')->where('closed_at', '>=', now()->subDays(90))->get(['created_at', 'closed_at'])->map(fn ($n) => Carbon::parse($n->created_at)->diffInHours($n->closed_at) / 24);

        $aging = ['d0_7' => 0, 'd8_14' => 0, 'd15_30' => 0, 'd30_plus' => 0];
        foreach ((clone $openN)->get(['created_at']) as $n) {
            $age = Carbon::parse($n->created_at)->diffInDays(now());
            $aging[$age <= 7 ? 'd0_7' : ($age <= 14 ? 'd8_14' : ($age <= 30 ? 'd15_30' : 'd30_plus'))]++;
        }

        $trend = [];
        $insM = $done()->selectRaw("DATE_FORMAT(inspection_date,'%Y-%m') m, SUM(result='pass') passed, SUM(result='conditional') conditional, SUM(result='fail') failed")->groupBy('m')->get()->keyBy('m');
        $raised = $ncr()->whereDate('created_at', '>=', $start)->selectRaw("DATE_FORMAT(created_at,'%Y-%m') m, COUNT(*) c")->groupBy('m')->pluck('c', 'm');
        $closed = $ncr()->whereNotNull('closed_at')->whereDate('closed_at', '>=', $start)->selectRaw("DATE_FORMAT(closed_at,'%Y-%m') m, COUNT(*) c")->groupBy('m')->pluck('c', 'm');
        for ($i = 0; $i < $months; $i++) {
            $k = $start->copy()->addMonths($i)->format('Y-m');
            $trend[] = ['month' => $k, 'passed' => (int) ($insM[$k]->passed ?? 0), 'conditional' => (int) ($insM[$k]->conditional ?? 0), 'failed' => (int) ($insM[$k]->failed ?? 0), 'ncr_raised' => (int) ($raised[$k] ?? 0), 'ncr_closed' => (int) ($closed[$k] ?? 0)];
        }

        $projects = DB::table('projects')->whereNull('deleted_at')->when($pid, fn ($q) => $q->where('id', $pid))->get(['id', 'name', 'project_code'])->map(function ($p) use ($start) {
            $ins = DB::table('inspections')->whereNull('deleted_at')->where('project_id', $p->id)->where('status', 'completed')->whereDate('inspection_date', '>=', $start);
            $n = (clone $ins)->count();
            $openNcr = DB::table('ncrs')->whereNull('deleted_at')->where('project_id', $p->id)->whereIn('status', Qms::OPEN);

            return ['id' => $p->id, 'name' => $p->name, 'code' => $p->project_code, 'inspections' => $n, 'pass_rate' => $n ? round((clone $ins)->where('result', 'pass')->count() / $n * 100, 1) : null,
                'avg_score' => $n ? round((float) (clone $ins)->avg('score'), 1) : null, 'open_ncrs' => (clone $openNcr)->count(), 'critical_open' => (clone $openNcr)->where('severity', 'critical')->count()];
        })->filter(fn ($p) => $p['inspections'] || $p['open_ncrs'])->values();

        return response()->json(['data' => [
            'filters' => ['project_id' => $pid, 'months' => $months],
            'kpis' => [
                'inspections' => $completed, 'scheduled' => $insp()->where('status', '!=', 'completed')->count(), 'overdue_inspections' => $insp()->where('status', '!=', 'completed')->whereDate('inspection_date', '<', $today)->count(),
                'pass_rate' => $completed ? round($pass / $completed * 100, 1) : null, 'avg_score' => $completed ? round((float) $done()->avg('score'), 1) : null,
                'open_ncrs' => (clone $openN)->count(), 'critical_open' => (clone $openN)->where('severity', 'critical')->count(), 'overdue_ncrs' => (clone $openN)->whereDate('due_date', '<', $today)->count(),
                'pending_verification' => $ncr()->where('status', 'pending_verification')->count(), 'avg_days_to_close' => $closedTimes->count() ? round($closedTimes->avg(), 1) : null,
                'overdue_actions' => DB::table('corrective_actions as a')->whereNull('a.deleted_at')->join('ncrs as n', 'n.id', '=', 'a.ncr_id')->whereNull('n.deleted_at')->where('a.status', '!=', 'completed')->whereDate('a.due_date', '<', $today)->when($pid, fn ($q) => $q->where('n.project_id', $pid))->count(),
            ],
            'result_split' => ['pass' => $pass, 'conditional' => $done()->where('result', 'conditional')->count(), 'fail' => $done()->where('result', 'fail')->count()],
            'ncr_by_severity' => (clone $openN)->groupBy('severity')->selectRaw('severity, COUNT(*) c')->pluck('c', 'severity'),
            'ncr_by_status' => $ncr()->groupBy('status')->selectRaw('status, COUNT(*) c')->pluck('c', 'status'),
            'ncr_by_category' => (clone $openN)->groupBy('category')->selectRaw('category, COUNT(*) c')->orderByDesc('c')->pluck('c', 'category'),
            'ncr_aging' => $aging, 'trend' => $trend, 'by_project' => $projects,
            'top_failing_items' => DB::table('checklist_items as ci')->whereNull('ci.deleted_at')->join('inspections as i', 'i.id', '=', 'ci.inspection_id')->whereNull('i.deleted_at')->where('ci.result', 'fail')->whereDate('i.inspection_date', '>=', $start)
                ->when($pid, fn ($q) => $q->where('i.project_id', $pid))->groupBy('ci.item_text')->selectRaw('ci.item_text, COUNT(*) c')->orderByDesc('c')->limit(8)->get(),
            'recent_ncrs' => $ncr()->whereIn('status', Qms::OPEN)->orderByRaw("FIELD(severity,'critical','major','minor')")->orderBy('due_date')->limit(8)->get(['id', 'ncr_no', 'title', 'severity', 'status', 'due_date']),
        ]]);
    }

    /** Printable compliance report: per-project and per-checklist pass rates for a period. */
    public function report(Request $request): JsonResponse
    {
        $from = $request->query('from', now()->startOfMonth()->subMonths(2)->toDateString());
        $to = $request->query('to', now()->toDateString());
        $pid = $request->integer('project_id') ?: null;
        $base = fn () => DB::table('inspections as i')->whereNull('i.deleted_at')->where('i.status', 'completed')->whereBetween('i.inspection_date', [$from, $to])->when($pid, fn ($q) => $q->where('i.project_id', $pid));

        $byChecklist = $base()->leftJoin('checklists as c', 'c.id', '=', 'i.checklist_id')->groupBy('c.name', 'i.type')
            ->selectRaw("COALESCE(c.name, 'Ad-hoc') name, i.type, COUNT(*) total, SUM(i.result='pass') passed, SUM(i.result='conditional') conditional, SUM(i.result='fail') failed, ROUND(AVG(i.score),1) avg_score")->orderByDesc('total')->get();
        $ncrs = DB::table('ncrs as n')->whereNull('n.deleted_at')->join('projects as p', 'p.id', '=', 'n.project_id')->whereBetween(DB::raw('DATE(n.created_at)'), [$from, $to])->when($pid, fn ($q) => $q->where('n.project_id', $pid))
            ->orderByDesc('n.id')->limit(200)->get(['n.ncr_no', 'n.title', 'p.name as project', 'n.severity', 'n.category', 'n.status', 'n.created_at', 'n.closed_at', 'n.due_date']);

        return response()->json(['data' => ['from' => $from, 'to' => $to, 'by_checklist' => $byChecklist, 'ncrs' => $ncrs,
            'totals' => ['inspections' => $base()->count(), 'passed' => $base()->where('i.result', 'pass')->count(), 'conditional' => $base()->where('i.result', 'conditional')->count(), 'failed' => $base()->where('i.result', 'fail')->count(), 'ncrs' => $ncrs->count(), 'ncrs_closed' => $ncrs->where('status', 'closed')->count()]]]);
    }
}
