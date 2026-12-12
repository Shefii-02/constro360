<?php

declare(strict_types=1);

namespace App\Modules\Company\Branch\Support;

use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Branch-wise numbers. Money and delivery metrics are attributed through the project's branch; people, leads, stock and
 * equipment through their own branch_id. Key 0 = "Unassigned" (no branch yet) so group totals always reconcile.
 */
final class BranchMetrics
{
    public const OPEN_NCR = ['open', 'in_progress', 'pending_verification'];

    /** @return array<int,array<string,float|int>> keyed by branch id (0 = unassigned) */
    public static function collect(string $from, string $to): array
    {
        $rows = [];
        $put = function (string $metric, $result) use (&$rows) {
            foreach ($result as $r) { $rows[(int) $r->bid][$metric] = (float) $r->v; }
        };
        $sel = fn ($q, string $expr, string $col = 'p.branch_id') => $q->selectRaw("COALESCE({$col}, 0) bid, {$expr} v")->groupBy('bid')->get();

        $put('invoiced', $sel(DB::table('invoices as i')->whereNull('i.deleted_at')->where('i.status', '!=', 'draft')->join('projects as p', 'p.id', '=', 'i.project_id')->whereBetween('i.invoice_date', [$from, $to]), 'SUM(i.amount)'));
        $put('collected', $sel(DB::table('payments_received as pr')->whereNull('pr.deleted_at')->join('invoices as i', 'i.id', '=', 'pr.invoice_id')->join('projects as p', 'p.id', '=', 'i.project_id')->whereBetween('pr.received_date', [$from, $to]), 'SUM(pr.amount)'));
        $put('expenses', $sel(DB::table('expenses as e')->whereNull('e.deleted_at')->where('e.status', 'approved')->join('projects as p', 'p.id', '=', 'e.project_id')->whereBetween('e.expense_date', [$from, $to]), 'SUM(e.amount)'));

        $paid = DB::table('payments_received')->whereNull('deleted_at')->groupBy('invoice_id')->selectRaw('invoice_id, SUM(amount) paid');
        $put('receivables', $sel(DB::table('invoices as i')->whereNull('i.deleted_at')->whereIn('i.status', ['sent', 'partially_paid', 'overdue'])->join('projects as p', 'p.id', '=', 'i.project_id')->leftJoinSub($paid, 'pd', 'pd.invoice_id', '=', 'i.id'), 'SUM(i.amount - COALESCE(pd.paid, 0))'));

        $put('active_projects', $sel(DB::table('projects as p')->whereNull('p.deleted_at')->whereIn('p.status', ['planning', 'active', 'on_hold']), 'COUNT(*)'));
        $put('total_projects', $sel(DB::table('projects as p')->whereNull('p.deleted_at'), 'COUNT(*)'));
        $put('budget', $sel(DB::table('budgets as b')->whereNull('b.deleted_at')->join('projects as p', 'p.id', '=', 'b.project_id'), 'SUM(b.total_budget)'));
        $put('delay_days', $sel(DB::table('delays as d')->join('projects as p', 'p.id', '=', 'd.project_id'), 'SUM(d.delay_days)'));
        $put('open_ncrs', $sel(DB::table('ncrs as n')->whereNull('n.deleted_at')->whereIn('n.status', self::OPEN_NCR)->join('projects as p', 'p.id', '=', 'n.project_id'), 'COUNT(*)'));
        $put('open_incidents', $sel(DB::table('safety_incidents as s')->whereNull('s.deleted_at')->whereNull('s.closed_at')->join('projects as p', 'p.id', '=', 's.project_id'), 'COUNT(*)'));
        $put('overdue_tasks', $sel(DB::table('tasks as t')->whereNull('t.deleted_at')->whereIn('t.status', ['open', 'in_progress'])->whereDate('t.due_date', '<', now())->join('projects as p', 'p.id', '=', 't.project_id'), 'COUNT(*)'));

        $put('headcount', $sel(DB::table('employees as e')->whereNull('e.deleted_at')->where('e.status', 'active'), 'COUNT(*)', 'e.branch_id'));
        $put('leads', $sel(DB::table('leads as l')->whereNull('l.deleted_at')->whereBetween(DB::raw('DATE(l.created_at)'), [$from, $to]), 'COUNT(*)', 'l.branch_id'));
        $put('leads_won', $sel(DB::table('leads as l')->whereNull('l.deleted_at')->where('l.status', 'won')->whereBetween(DB::raw('DATE(l.created_at)'), [$from, $to]), 'COUNT(*)', 'l.branch_id'));
        $put('leads_lost', $sel(DB::table('leads as l')->whereNull('l.deleted_at')->where('l.status', 'lost')->whereBetween(DB::raw('DATE(l.created_at)'), [$from, $to]), 'COUNT(*)', 'l.branch_id'));
        $put('pipeline', $sel(DB::table('leads as l')->whereNull('l.deleted_at')->whereNotIn('l.status', ['won', 'lost']), 'SUM(l.estimated_value)', 'l.branch_id'));
        $put('warehouses', $sel(DB::table('warehouses as w')->whereNull('w.deleted_at')->where('w.is_active', true), 'COUNT(*)', 'w.branch_id'));
        $put('equipment', $sel(DB::table('equipment_assets as q')->whereNull('q.deleted_at'), 'COUNT(*)', 'q.branch_id'));

        $keys = ['invoiced', 'collected', 'expenses', 'receivables', 'active_projects', 'total_projects', 'budget', 'delay_days', 'open_ncrs', 'open_incidents', 'overdue_tasks', 'headcount', 'leads', 'leads_won', 'leads_lost', 'pipeline', 'warehouses', 'equipment'];
        $out = [];
        foreach ($rows as $bid => $m) {
            $out[$bid] = self::finish(array_merge(array_fill_keys($keys, 0.0), $m));
        }

        return $out;
    }

    public static function blank(): array
    {
        return self::finish(array_fill_keys(['invoiced', 'collected', 'expenses', 'receivables', 'active_projects', 'total_projects', 'budget', 'delay_days', 'open_ncrs', 'open_incidents', 'overdue_tasks', 'headcount', 'leads', 'leads_won', 'leads_lost', 'pipeline', 'warehouses', 'equipment'], 0.0));
    }

    public static function finish(array $m): array
    {
        $m['profit'] = round($m['invoiced'] - $m['expenses'], 2);
        $m['cash_profit'] = round($m['collected'] - $m['expenses'], 2);
        $m['margin_pct'] = $m['invoiced'] > 0 ? round($m['profit'] / $m['invoiced'] * 100, 1) : null;
        $m['collection_pct'] = $m['invoiced'] > 0 ? round($m['collected'] / $m['invoiced'] * 100, 1) : null;
        $m['budget_used_pct'] = $m['budget'] > 0 ? round($m['expenses'] / $m['budget'] * 100, 1) : null;
        $decided = $m['leads_won'] + $m['leads_lost'];
        $m['win_rate_pct'] = $decided > 0 ? round($m['leads_won'] / $decided * 100, 1) : null;
        $m['revenue_per_head'] = $m['headcount'] > 0 ? round($m['invoiced'] / $m['headcount'], 0) : null;

        return $m;
    }

    public static function sum(array $rows): array
    {
        $tot = self::blank();
        foreach ($rows as $r) {
            foreach ($tot as $k => $_) {
                if (is_numeric($r[$k] ?? null) && ! in_array($k, ['margin_pct', 'collection_pct', 'budget_used_pct', 'win_rate_pct', 'revenue_per_head', 'profit', 'cash_profit'], true)) { $tot[$k] += (float) $r[$k]; }
            }
        }

        return self::finish($tot);
    }

    /** Monthly invoiced / expenses / profit for one branch or all (branch null) between two dates. */
    public static function monthly(?int $branchId, Carbon $start, int $months, bool $includeDescendants = false): array
    {
        $ids = $branchId ? ($includeDescendants ? self::descendantIds($branchId) : [$branchId]) : null;
        $scope = fn ($q) => $ids ? $q->whereIn('p.branch_id', $ids) : $q;
        $inv = $scope(DB::table('invoices as i')->whereNull('i.deleted_at')->where('i.status', '!=', 'draft')->join('projects as p', 'p.id', '=', 'i.project_id')->whereDate('i.invoice_date', '>=', $start))
            ->selectRaw("DATE_FORMAT(i.invoice_date,'%Y-%m') m, SUM(i.amount) v")->groupBy('m')->pluck('v', 'm');
        $exp = $scope(DB::table('expenses as e')->whereNull('e.deleted_at')->where('e.status', 'approved')->join('projects as p', 'p.id', '=', 'e.project_id')->whereDate('e.expense_date', '>=', $start))
            ->selectRaw("DATE_FORMAT(e.expense_date,'%Y-%m') m, SUM(e.amount) v")->groupBy('m')->pluck('v', 'm');
        $col = $scope(DB::table('payments_received as pr')->whereNull('pr.deleted_at')->join('invoices as i', 'i.id', '=', 'pr.invoice_id')->join('projects as p', 'p.id', '=', 'i.project_id')->whereDate('pr.received_date', '>=', $start))
            ->selectRaw("DATE_FORMAT(pr.received_date,'%Y-%m') m, SUM(pr.amount) v")->groupBy('m')->pluck('v', 'm');
        $out = [];
        for ($i = 0; $i < $months; $i++) {
            $k = $start->copy()->addMonths($i)->format('Y-m');
            $r = (float) ($inv[$k] ?? 0); $e = (float) ($exp[$k] ?? 0);
            $out[] = ['month' => $k, 'revenue' => $r, 'expenses' => $e, 'profit' => round($r - $e, 2), 'collected' => (float) ($col[$k] ?? 0)];
        }

        return $out;
    }

    /** The branch itself plus every branch beneath it. */
    public static function descendantIds(int $id): array
    {
        $all = DB::table('branches')->whereNull('deleted_at')->pluck('parent_id', 'id')->all();
        $ids = [$id];
        $grew = true;
        while ($grew) {
            $grew = false;
            foreach ($all as $bid => $pid) {
                if ($pid && in_array($pid, $ids, true) && ! in_array($bid, $ids, true)) { $ids[] = $bid; $grew = true; }
            }
        }

        return $ids;
    }
}
