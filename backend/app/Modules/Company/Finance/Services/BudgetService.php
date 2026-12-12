<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Services;

use App\Modules\Company\Finance\Models\BudgetLine;
use App\Modules\Company\ProjectExecution\Models\Project;
use Illuminate\Support\Facades\DB;

/**
 * Budget allocation per project/category and budget-vs-actual.
 *
 * Actual cost per category comes from the documents that commit money:
 *   material     -> purchase orders (excluding draft/cancelled) on the project's requisitions
 *   subcontract  -> approved/paid contractor running bills on the project's work orders
 *   everything   -> approved expenses in that category (petty cash spends are
 *                   already expenses, so they're not counted twice)
 */
final class BudgetService
{
    public function upsertLines(int $projectId, array $lines): void
    {
        DB::transaction(function () use ($projectId, $lines) {
            foreach ($lines as $line) {
                BudgetLine::query()->updateOrCreate(
                    [
                        'project_id' => $projectId,
                        'cost_center_id' => $line['cost_center_id'] ?? null,
                        'category' => $line['category'],
                    ],
                    ['amount' => $line['amount'], 'notes' => $line['notes'] ?? null],
                );
            }
        });
    }

    public function actualByCategory(int $projectId, ?string $from = null, ?string $to = null): array
    {
        $actual = array_fill_keys(BudgetLine::CATEGORIES, 0.0);

        $expenses = DB::table('expenses')
            ->where('project_id', $projectId)->where('status', 'approved')->whereNull('deleted_at')
            ->when($from, fn ($q) => $q->whereDate('expense_date', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('expense_date', '<=', $to))
            ->groupBy('category')->selectRaw('category, SUM(amount) as total')->pluck('total', 'category');
        foreach ($expenses as $cat => $total) {
            $actual[array_key_exists($cat, $actual) ? $cat : 'other'] += (float) $total;
        }

        $actual['material'] += (float) DB::table('purchase_orders as po')
            ->join('purchase_requisitions as pr', 'pr.id', '=', 'po.requisition_id')
            ->where('pr.project_id', $projectId)
            ->whereNotIn('po.status', ['draft', 'cancelled'])->whereNull('po.deleted_at')
            ->when($from, fn ($q) => $q->whereDate('po.created_at', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('po.created_at', '<=', $to))
            ->sum('po.total_amount');

        $actual['subcontract'] += (float) DB::table('running_bills as rb')
            ->join('work_orders as wo', 'wo.id', '=', 'rb.work_order_id')
            ->where('wo.project_id', $projectId)
            ->whereIn('rb.status', ['approved', 'paid'])->whereNull('rb.deleted_at')
            ->when($from, fn ($q) => $q->whereDate('rb.submitted_at', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('rb.submitted_at', '<=', $to))
            ->sum(DB::raw('COALESCE(rb.amount_approved, rb.amount_claimed)'));

        return array_map(fn ($v) => round($v, 2), $actual);
    }

    public function budgetVsActual(Project $project): array
    {
        $budgeted = BudgetLine::query()->where('project_id', $project->id)
            ->groupBy('category')->selectRaw('category, SUM(amount) as total')->pluck('total', 'category');
        $actual = $this->actualByCategory($project->id);

        $rows = [];
        foreach (BudgetLine::CATEGORIES as $cat) {
            $b = round((float) ($budgeted[$cat] ?? 0), 2);
            $a = $actual[$cat];
            if ($b == 0.0 && $a == 0.0) {
                continue;
            }
            $rows[] = [
                'category' => $cat,
                'budget' => $b,
                'actual' => $a,
                'variance' => round($b - $a, 2),
                'utilization_percent' => $b > 0 ? round($a / $b * 100, 1) : null,
            ];
        }

        $approvedBudget = $project->budget_id
            ? (float) DB::table('budgets')->where('id', $project->budget_id)->value('total_budget')
            : null;
        $allocated = round(array_sum(array_column($rows, 'budget')), 2);
        $spent = round(array_sum(array_column($rows, 'actual')), 2);

        return [
            'project' => ['id' => $project->id, 'name' => $project->name, 'code' => $project->project_code],
            'approved_budget' => $approvedBudget,
            'allocated' => $allocated,
            'unallocated' => $approvedBudget !== null ? round($approvedBudget - $allocated, 2) : null,
            'actual' => $spent,
            'variance' => round($allocated - $spent, 2),
            'rows' => $rows,
        ];
    }
}
