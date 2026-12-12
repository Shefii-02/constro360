<?php

declare(strict_types=1);

namespace App\Modules\Company\ExecutiveBI\Services;

use App\Modules\Company\Finance\Models\Expense;
use App\Modules\Company\Finance\Models\Invoice;
use App\Modules\Company\ProjectExecution\Models\Project;

/**
 * Company-WIDE aggregation — no project_id scoping anywhere in here. This
 * is the deliberate difference from Module 13 (Advanced Analytics), which
 * is always scoped to a single project. Executive dashboards answer "how
 * is the business doing" not "how is this project doing" — same
 * read-directly-from-Models pattern as Module 13, applied across the
 * whole `projects` table instead of one row of it.
 */
final class CeoDashboardService
{
    public function summary(): array
    {
        $revenue = (float) Invoice::query()->sum('amount');
        $collected = (float) Invoice::query()
            ->join('payments_received', 'invoices.id', '=', 'payments_received.invoice_id')
            ->sum('payments_received.amount');
        $expenses = (float) Expense::query()->where('status', 'approved')->sum('amount');

        return [
            'total_invoiced' => $revenue,
            'total_collected' => $collected,
            'total_approved_expenses' => $expenses,
            'gross_profitability' => round($collected - $expenses, 2),
            'active_projects' => Project::query()->where('status', 'active')->count(),
            'projects_by_status' => Project::query()
                ->selectRaw('status, count(*) as count')
                ->groupBy('status')
                ->pluck('count', 'status'),
        ];
    }
}
