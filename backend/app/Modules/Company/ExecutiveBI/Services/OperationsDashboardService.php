<?php

declare(strict_types=1);

namespace App\Modules\Company\ExecutiveBI\Services;

use App\Modules\Company\ProjectExecution\Models\Delay;
use App\Modules\Company\ProjectExecution\Models\Project;

final class OperationsDashboardService
{
    public function summary(): array
    {
        $activeProjectIds = Project::query()->where('status', 'active')->pluck('id');

        return [
            'active_project_count' => $activeProjectIds->count(),
            'total_delay_days_this_month' => (int) Delay::query()
                ->whereIn('project_id', $activeProjectIds)
                ->sum('delay_days'),
            'projects_with_open_delays' => Delay::query()
                ->whereIn('project_id', $activeProjectIds)
                ->distinct('project_id')
                ->count('project_id'),
        ];
    }
}
