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

/** Group-level reports across branches (Super Admin / CEO / HR Manager). */
final class BranchReportController extends Controller
{
    /** Consolidation + comparison: one row per branch, group totals, regions, ranking. */
    public function dashboard(Request $request): JsonResponse
    {
        $this->admin($request);
        [$from, $to] = $this->range($request);
        $m = BranchMetrics::collect($from, $to);
        $branches = DB::table('branches')->whereNull('deleted_at')->orderByDesc('is_head_office')->orderBy('name')->get();
        $names = $branches->pluck('name', 'id');

        $rows = $branches->map(function ($b) use ($m, $from, $to) {
            $x = $m[$b->id] ?? BranchMetrics::blank();
            $months = max(1, (int) (Carbon::parse($from)->diffInMonths(Carbon::parse($to)) + 1));
            $revT = $b->annual_revenue_target ? (float) $b->annual_revenue_target / 12 * $months : null;

            return ['id' => $b->id, 'code' => $b->code, 'name' => $b->name, 'type' => $b->type, 'region' => $b->region, 'parent_id' => $b->parent_id, 'status' => $b->status,
                'revenue_target_period' => $revT ? round($revT, 0) : null, 'target_achievement_pct' => $revT ? round($x['invoiced'] / $revT * 100, 1) : null] + $x;
        })->values();
        if (isset($m[0])) { $rows->push(['id' => 0, 'code' => '—', 'name' => 'Unassigned', 'type' => 'none', 'region' => null, 'parent_id' => null, 'status' => 'active', 'revenue_target_period' => null, 'target_achievement_pct' => null] + $m[0]); }

        $regions = $rows->groupBy(fn ($r) => $r['region'] ?: ($r['id'] === 0 ? 'Unassigned' : 'No region'))->map(fn ($g, $name) => ['region' => $name, 'branches' => $g->count()] + BranchMetrics::sum($g->all()))->values();
        $live = $rows->filter(fn ($r) => $r['invoiced'] > 0 || $r['expenses'] > 0);

        return response()->json(['data' => [
            'from' => $from, 'to' => $to, 'branches' => $rows, 'totals' => BranchMetrics::sum($rows->all()), 'regions' => $regions,
            'ranking' => ['revenue' => $live->sortByDesc('invoiced')->take(5)->map(fn ($r) => ['name' => $r['name'], 'value' => $r['invoiced']])->values(), 'profit' => $live->sortByDesc('profit')->take(5)->map(fn ($r) => ['name' => $r['name'], 'value' => $r['profit']])->values(),
                'margin' => $live->filter(fn ($r) => $r['margin_pct'] !== null)->sortByDesc('margin_pct')->take(5)->map(fn ($r) => ['name' => $r['name'], 'value' => $r['margin_pct']])->values()],
            'names' => $names,
        ]]);
    }

    /** Monthly revenue / profit per branch (top N by revenue) + group line. */
    public function trend(Request $request): JsonResponse
    {
        $this->admin($request);
        $months = max(3, min(24, (int) $request->query('months', 12)));
        $start = Carbon::now()->startOfMonth()->subMonths($months - 1);
        $top = DB::table('invoices as i')->whereNull('i.deleted_at')->where('i.status', '!=', 'draft')->join('projects as p', 'p.id', '=', 'i.project_id')->whereDate('i.invoice_date', '>=', $start)
            ->groupBy('p.branch_id')->orderByRaw('SUM(i.amount) DESC')->limit(5)->pluck('p.branch_id')->filter()->values();
        $names = DB::table('branches')->pluck('name', 'id');
        $series = $top->map(fn ($id) => ['id' => $id, 'name' => $names[$id] ?? "#{$id}", 'monthly' => BranchMetrics::monthly((int) $id, $start, $months)])->all();

        return response()->json(['data' => ['months' => $months, 'group' => BranchMetrics::monthly(null, $start, $months), 'branches' => $series]]);
    }

    /** Consolidated P&L: per-branch revenue, cost by category and profit, plus group total. */
    public function pnl(Request $request): JsonResponse
    {
        $this->admin($request);
        [$from, $to] = $this->range($request);
        $m = BranchMetrics::collect($from, $to);
        $cats = DB::table('expenses as e')->whereNull('e.deleted_at')->where('e.status', 'approved')->join('projects as p', 'p.id', '=', 'e.project_id')->whereBetween('e.expense_date', [$from, $to])
            ->selectRaw('COALESCE(p.branch_id,0) bid, e.category, SUM(e.amount) v')->groupBy('bid', 'e.category')->get();
        $catList = $cats->pluck('category')->unique()->sort()->values();
        $names = DB::table('branches')->whereNull('deleted_at')->pluck('name', 'id')->all() + [0 => 'Unassigned'];
        $codes = DB::table('branches')->pluck('code', 'id')->all() + [0 => '—'];

        $rows = collect(array_keys($names))->map(function ($bid) use ($m, $cats, $catList, $names, $codes) {
            $x = $m[$bid] ?? BranchMetrics::blank();
            if ($bid === 0 && $x['invoiced'] == 0 && $x['expenses'] == 0) { return null; }

            return ['id' => $bid, 'code' => $codes[$bid], 'name' => $names[$bid], 'revenue' => $x['invoiced'], 'collected' => $x['collected'], 'expenses' => $x['expenses'], 'profit' => $x['profit'], 'margin_pct' => $x['margin_pct'],
                'categories' => $catList->mapWithKeys(fn ($c) => [$c => (float) ($cats->first(fn ($r) => (int) $r->bid === $bid && $r->category === $c)->v ?? 0)])];
        })->filter()->values();

        return response()->json(['data' => ['from' => $from, 'to' => $to, 'categories' => $catList, 'rows' => $rows,
            'totals' => ['revenue' => $rows->sum('revenue'), 'collected' => $rows->sum('collected'), 'expenses' => $rows->sum('expenses'), 'profit' => $rows->sum('profit'),
                'margin_pct' => $rows->sum('revenue') > 0 ? round($rows->sum('profit') / $rows->sum('revenue') * 100, 1) : null, 'categories' => $catList->mapWithKeys(fn ($c) => [$c => $rows->sum(fn ($r) => $r['categories'][$c] ?? 0)])]]]);
    }

    /** Project profitability across the group, with each project's branch. */
    public function profitability(Request $request): JsonResponse
    {
        $this->admin($request);
        [$from, $to] = $this->range($request);
        $inv = DB::table('invoices')->whereNull('deleted_at')->where('status', '!=', 'draft')->whereBetween('invoice_date', [$from, $to])->groupBy('project_id')->selectRaw('project_id, SUM(amount) v')->pluck('v', 'project_id');
        $exp = DB::table('expenses')->whereNull('deleted_at')->where('status', 'approved')->whereBetween('expense_date', [$from, $to])->groupBy('project_id')->selectRaw('project_id, SUM(amount) v')->pluck('v', 'project_id');
        $rows = DB::table('projects as p')->whereNull('p.deleted_at')->leftJoin('branches as b', 'b.id', '=', 'p.branch_id')->get(['p.id', 'p.project_code', 'p.name', 'p.status', 'b.name as branch'])
            ->map(function ($p) use ($inv, $exp) {
                $i = (float) ($inv[$p->id] ?? 0); $e = (float) ($exp[$p->id] ?? 0);

                return ['id' => $p->id, 'code' => $p->project_code, 'name' => $p->name, 'status' => $p->status, 'branch' => $p->branch ?? 'Unassigned', 'revenue' => $i, 'expenses' => $e, 'profit' => $i - $e, 'margin_pct' => $i > 0 ? round(($i - $e) / $i * 100, 1) : null];
            })->filter(fn ($r) => $r['revenue'] > 0 || $r['expenses'] > 0)->sortByDesc('profit')->values();

        return response()->json(['data' => ['from' => $from, 'to' => $to, 'projects' => $rows]]);
    }

    private function range(Request $request): array
    {
        $to = $request->query('to', now()->toDateString());
        $from = $request->query('from', Carbon::parse($to)->subMonths(11)->startOfMonth()->toDateString());

        return [$from, $to];
    }

    private function admin(Request $request): void
    {
        abort_unless(Hr::isAdmin($request->user()), 403, 'Group reports are available to Super Admin, CEO and HR Manager.');
    }
}
