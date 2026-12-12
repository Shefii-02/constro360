<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Services;

use App\Modules\Company\Finance\Models\BudgetLine;
use Carbon\CarbonImmutable;
use Carbon\CarbonPeriod;
use Illuminate\Support\Facades\DB;

/**
 * Management financial reports built from operational records.
 *
 * Revenue is invoiced value before GST (GST collected is a liability, not
 * income). Costs follow BudgetService::actualByCategory. Labour wages are
 * not linked to projects in this schema, so they appear only in
 * company-wide reports.
 */
final class FinancialReportService
{
    public function __construct(private readonly BudgetService $budgets) {}

    public function profitAndLoss(?int $projectId, string $from, string $to): array
    {
        $revenue = (float) DB::table('invoices')
            ->whereNull('deleted_at')->where('status', '!=', 'draft')
            ->when($projectId, fn ($q) => $q->where('project_id', $projectId))
            ->whereBetween(DB::raw('COALESCE(invoice_date, DATE(created_at))'), [$from, $to])
            ->sum('subtotal');

        // Draft invoices aren't revenue until they are sent; surface them so
        // the gap between "invoices created" and "revenue" is visible.
        $draft = DB::table('invoices')
            ->whereNull('deleted_at')->where('status', 'draft')
            ->when($projectId, fn ($q) => $q->where('project_id', $projectId))
            ->whereBetween(DB::raw('COALESCE(invoice_date, DATE(created_at))'), [$from, $to]);

        $projectIds = $projectId
            ? [$projectId]
            : DB::table('projects')->whereNull('deleted_at')->pluck('id')->all();

        $costs = array_fill_keys(BudgetLine::CATEGORIES, 0.0);
        foreach ($projectIds as $id) {
            foreach ($this->budgets->actualByCategory((int) $id, $from, $to) as $cat => $v) {
                $costs[$cat] += $v;
            }
        }
        if (! $projectId) {
            $costs['labour'] += (float) DB::table('wages')->whereNull('deleted_at')
                ->where('status', 'paid')->whereBetween(DB::raw('DATE(paid_at)'), [$from, $to])->sum('net_amount');
        }

        $costs = array_map(fn ($v) => round($v, 2), $costs);
        $totalCost = round(array_sum($costs), 2);
        $profit = round($revenue - $totalCost, 2);

        return [
            'period' => ['from' => $from, 'to' => $to],
            'project_id' => $projectId,
            'revenue' => round($revenue, 2),
            'draft_invoiced' => round((float) (clone $draft)->sum('subtotal'), 2),
            'draft_count' => (clone $draft)->count(),
            'costs' => $costs,
            'total_cost' => $totalCost,
            'gross_profit' => $profit,
            'margin_percent' => $revenue > 0 ? round($profit / $revenue * 100, 1) : null,
        ];
    }

    /**
     * Month-by-month cash in vs cash out. Purchase orders have no payment
     * records in this schema, so supplier payments appear only once they are
     * booked as expenses.
     */
    public function cashFlow(?int $projectId, string $from, string $to): array
    {
        $month = "DATE_FORMAT(%s, '%%Y-%%m')";
        $scope = fn ($q, $col = 'project_id') => $projectId ? $q->where($col, $projectId) : $q;

        $inflow = DB::table('payments_received as p')->join('invoices as i', 'i.id', '=', 'p.invoice_id')
            ->whereNull('p.deleted_at')->tap(fn ($q) => $scope($q, 'i.project_id'))
            ->whereBetween('p.received_date', [$from, $to])
            ->groupByRaw(sprintf($month, 'p.received_date'))
            ->selectRaw(sprintf($month, 'p.received_date').' as m, SUM(p.amount) as total')->pluck('total', 'm');

        // Petty cash is counted when head office funds the site, not when it's spent,
        // so petty-cash-paid expenses are excluded here.
        $expenses = DB::table('expenses')->whereNull('deleted_at')->where('status', 'approved')
            ->where('payment_mode', '!=', 'petty_cash')->tap($scope)
            ->whereBetween('expense_date', [$from, $to])
            ->groupByRaw(sprintf($month, 'expense_date'))
            ->selectRaw(sprintf($month, 'expense_date').' as m, SUM(amount) as total')->pluck('total', 'm');

        $pettyNet = DB::table('petty_cash')->whereNull('deleted_at')->whereIn('type', ['fund', 'return'])->tap($scope)
            ->whereBetween('date', [$from, $to])
            ->groupByRaw(sprintf($month, 'date'))
            ->selectRaw(sprintf($month, 'date')." as m, SUM(CASE WHEN type = 'fund' THEN amount ELSE -amount END) as total")
            ->pluck('total', 'm');

        $bills = DB::table('running_bills as rb')->join('work_orders as wo', 'wo.id', '=', 'rb.work_order_id')
            ->whereNull('rb.deleted_at')->where('rb.status', 'paid')->tap(fn ($q) => $scope($q, 'wo.project_id'))
            ->whereBetween(DB::raw('DATE(rb.updated_at)'), [$from, $to])
            ->groupByRaw(sprintf($month, 'rb.updated_at'))
            ->selectRaw(sprintf($month, 'rb.updated_at').' as m, SUM(COALESCE(rb.amount_approved, rb.amount_claimed)) as total')
            ->pluck('total', 'm');

        $wages = $projectId ? collect() : DB::table('wages')->whereNull('deleted_at')->where('status', 'paid')
            ->whereBetween(DB::raw('DATE(paid_at)'), [$from, $to])
            ->groupByRaw(sprintf($month, 'paid_at'))
            ->selectRaw(sprintf($month, 'paid_at').' as m, SUM(net_amount) as total')->pluck('total', 'm');

        $rows = [];
        $cumulative = 0.0;
        foreach (CarbonPeriod::create(CarbonImmutable::parse($from)->startOfMonth(), '1 month', CarbonImmutable::parse($to)->startOfMonth()) as $d) {
            $m = $d->format('Y-m');
            $in = round((float) ($inflow[$m] ?? 0), 2);
            $out = [
                'expenses' => round((float) ($expenses[$m] ?? 0), 2),
                'petty_cash' => round((float) ($pettyNet[$m] ?? 0), 2),
                'contractor_bills' => round((float) ($bills[$m] ?? 0), 2),
                'wages' => round((float) ($wages[$m] ?? 0), 2),
            ];
            $outTotal = round(array_sum($out), 2);
            $cumulative = round($cumulative + $in - $outTotal, 2);
            $rows[] = ['month' => $m, 'inflow' => $in, 'outflow' => $outTotal, 'outflow_breakdown' => $out, 'net' => round($in - $outTotal, 2), 'cumulative' => $cumulative];
        }

        return [
            'period' => ['from' => $from, 'to' => $to],
            'months' => $rows,
            'total_inflow' => round(array_sum(array_column($rows, 'inflow')), 2),
            'total_outflow' => round(array_sum(array_column($rows, 'outflow')), 2),
            'net' => $cumulative,
        ];
    }

    /** Marks sent/part-paid invoices past due as overdue. Returns rows changed. */
    public function markOverdue(): int
    {
        return DB::table('invoices')->whereNull('deleted_at')
            ->whereIn('status', ['sent', 'partially_paid'])
            ->whereDate('due_date', '<', now()->toDateString())
            ->update(['status' => 'overdue', 'updated_at' => now()]);
    }

    public function receivables(?int $projectId = null): array
    {
        $this->markOverdue();
        $today = CarbonImmutable::today();

        $rows = DB::table('invoices as i')
            ->leftJoin('clients as c', 'c.id', '=', 'i.client_id')
            ->leftJoin('projects as p', 'p.id', '=', 'i.project_id')
            ->leftJoinSub(
                DB::table('payments_received')->whereNull('deleted_at')->groupBy('invoice_id')->selectRaw('invoice_id, SUM(amount) as paid'),
                'pay', 'pay.invoice_id', '=', 'i.id'
            )
            ->whereNull('i.deleted_at')->whereIn('i.status', ['sent', 'partially_paid', 'overdue'])
            ->when($projectId, fn ($q) => $q->where('i.project_id', $projectId))
            ->selectRaw('i.id, i.invoice_number, i.due_date, i.amount, COALESCE(pay.paid, 0) as paid, c.name as client, p.name as project')
            ->orderBy('i.due_date')
            ->get()
            ->map(function ($r) use ($today) {
                $balance = round((float) $r->amount - (float) $r->paid, 2);
                $days = $r->due_date ? (int) CarbonImmutable::parse($r->due_date)->diffInDays($today, false) : 0;
                $bucket = $days <= 0 ? 'current' : ($days <= 30 ? '1_30' : ($days <= 60 ? '31_60' : ($days <= 90 ? '61_90' : '90_plus')));

                return (array) $r + ['balance' => $balance, 'days_overdue' => max(0, $days), 'bucket' => $bucket];
            })
            ->filter(fn ($r) => $r['balance'] > 0)
            ->values();

        $buckets = array_fill_keys(['current', '1_30', '31_60', '61_90', '90_plus'], 0.0);
        foreach ($rows as $r) {
            $buckets[$r['bucket']] += $r['balance'];
        }

        return [
            'total' => round($rows->sum('balance'), 2),
            'aging' => array_map(fn ($v) => round($v, 2), $buckets),
            'invoices' => $rows,
        ];
    }

    public function payables(?int $projectId = null): array
    {
        $bills = DB::table('running_bills as rb')
            ->join('work_orders as wo', 'wo.id', '=', 'rb.work_order_id')
            ->leftJoin('contractors as c', 'c.id', '=', 'wo.contractor_id')
            ->whereNull('rb.deleted_at')->where('rb.status', 'approved')
            ->when($projectId, fn ($q) => $q->where('wo.project_id', $projectId))
            ->selectRaw("'contractor_bill' as type, rb.id, rb.bill_number as reference, c.name as party, COALESCE(rb.amount_approved, rb.amount_claimed) as amount, rb.submitted_at as since")
            ->get();

        $pos = DB::table('purchase_orders as po')
            ->join('purchase_requisitions as pr', 'pr.id', '=', 'po.requisition_id')
            ->leftJoin('vendors as v', 'v.id', '=', 'po.vendor_id')
            ->whereNull('po.deleted_at')->whereIn('po.status', ['sent', 'acknowledged', 'partially_received'])
            ->when($projectId, fn ($q) => $q->where('pr.project_id', $projectId))
            ->selectRaw("'purchase_order' as type, po.id, po.po_number as reference, v.name as party, po.total_amount as amount, po.created_at as since")
            ->get();

        $wages = $projectId ? collect() : DB::table('wages as w')->join('labourers as l', 'l.id', '=', 'w.labourer_id')
            ->whereNull('w.deleted_at')->where('w.status', 'pending')
            ->selectRaw("'wages' as type, w.id, CONCAT(w.period_start, ' to ', w.period_end) as reference, l.name as party, w.net_amount as amount, w.created_at as since")
            ->get();

        $all = $bills->concat($pos)->concat($wages)->map(fn ($r) => (array) $r + ['amount' => round((float) $r->amount, 2)])->values();

        return [
            'total' => round($all->sum('amount'), 2),
            'by_type' => [
                'contractor_bills' => round($bills->sum('amount'), 2),
                'purchase_orders' => round($pos->sum('amount'), 2),
                'wages' => round($wages->sum('amount'), 2),
            ],
            'items' => $all,
        ];
    }

    public function projectProfitability(): array
    {
        return DB::table('projects')->whereNull('deleted_at')->orderBy('name')->get(['id', 'project_code', 'name', 'status', 'budget_id'])
            ->map(function ($p) {
                $invoiced = (float) DB::table('invoices')->whereNull('deleted_at')->where('project_id', $p->id)->where('status', '!=', 'draft')->sum('subtotal');
                $collected = (float) DB::table('payments_received as pr')->join('invoices as i', 'i.id', '=', 'pr.invoice_id')
                    ->whereNull('pr.deleted_at')->where('i.project_id', $p->id)->sum('pr.amount');
                $cost = array_sum($this->budgets->actualByCategory($p->id));
                $budget = (float) BudgetLine::query()->where('project_id', $p->id)->sum('amount')
                    ?: (float) ($p->budget_id ? DB::table('budgets')->where('id', $p->budget_id)->value('total_budget') : 0);
                $profit = $invoiced - $cost;

                return [
                    'project_id' => $p->id,
                    'code' => $p->project_code,
                    'name' => $p->name,
                    'status' => $p->status,
                    'budget' => round($budget, 2),
                    'invoiced' => round($invoiced, 2),
                    'collected' => round($collected, 2),
                    'cost' => round($cost, 2),
                    'profit' => round($profit, 2),
                    'margin_percent' => $invoiced > 0 ? round($profit / $invoiced * 100, 1) : null,
                    'budget_used_percent' => $budget > 0 ? round($cost / $budget * 100, 1) : null,
                ];
            })
            ->all();
    }
}
