<?php

declare(strict_types=1);

namespace App\Modules\Company\Analytics\Services;

use App\Modules\Company\Estimation\Models\Budget;
use App\Modules\Company\Finance\Models\Expense;
use App\Modules\Company\ProjectExecution\Models\Project;
use App\Modules\Company\ProjectExecution\Models\ProgressUpdate;

/**
 * Read-only queries across other modules' tables — deliberately NOT going
 * through those modules' Services (which enforce write-side business
 * rules that don't apply here) or Repositories (scoped to that module's
 * own use cases). Analytics reads directly from the Eloquent models,
 * which is the accepted pattern for a reporting layer: it depends on
 * other modules' Models, never their Services.
 */
final class ProjectAnalyticsService
{
    public function progress(int $projectId): array
    {
        $latestPerActivity = ProgressUpdate::query()
            ->where('project_id', $projectId)
            ->whereNotNull('activity_id')
            ->orderByDesc('report_date')
            ->get()
            ->unique('activity_id');

        $overall = $latestPerActivity->isEmpty()
            ? 0.0
            : round((float) $latestPerActivity->avg('percent_complete'), 2);

        return [
            'project_id' => $projectId,
            'overall_percent_complete' => $overall,
            'activities_tracked' => $latestPerActivity->count(),
        ];
    }

    public function budgetVsActual(int $projectId): array
    {
        $budget = Budget::query()->where('project_id', $projectId)->first();
        $totalBudget = (float) ($budget->total_budget ?? 0);

        $actualExpenses = (float) Expense::query()
            ->where('project_id', $projectId)
            ->where('status', 'approved')
            ->sum('amount');

        return [
            'project_id' => $projectId,
            'total_budget' => $totalBudget,
            'actual_spend' => $actualExpenses,
            'variance' => round($totalBudget - $actualExpenses, 2),
            'utilization_percent' => $totalBudget > 0 ? round(($actualExpenses / $totalBudget) * 100, 2) : null,
        ];
    }

    public function resourceUtilization(int $projectId): array
    {
        $project = Project::query()->with('team')->findOrFail($projectId);

        return [
            'project_id' => $projectId,
            'team_size' => $project->team->count(),
            'status' => $project->status,
        ];
    }
}
