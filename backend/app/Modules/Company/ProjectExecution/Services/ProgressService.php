<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Services;

use App\Models\User;
use App\Modules\Company\ProjectExecution\Models\Delay;
use App\Modules\Company\ProjectExecution\Models\Milestone;
use App\Modules\Company\ProjectExecution\Models\ProgressUpdate;
use App\Modules\Company\ProjectExecution\Models\Project;
use App\Modules\Company\Shared\Services\FeatureAccessService;
use Illuminate\Validation\ValidationException;

final class ProgressService
{
    public function __construct(private readonly FeatureAccessService $access) {}

    public function logProgress(Project $project, array $data, User $actor): ProgressUpdate
    {
        if (! $this->access->isFeatureEnabled('PROJECT_EXECUTION.PROGRESS_MONITORING')) {
            throw ValidationException::withMessages(['feature' => 'Progress Monitoring is not enabled for this account.']);
        }

        return $project->progressUpdates()->create([
            ...$data,
            'reported_by' => $actor->id,
        ]);
    }

    public function addMilestone(Project $project, array $data): Milestone
    {
        return $project->milestones()->create($data);
    }

    public function markMilestoneAchieved(Milestone $milestone, string $actualDate): Milestone
    {
        $milestone->update([
            'actual_date' => $actualDate,
            'status' => $actualDate > $milestone->target_date->toDateString() ? 'delayed' : 'achieved',
        ]);

        return $milestone->fresh();
    }

    public function logDelay(Project $project, array $data, User $actor): Delay
    {
        if (! $this->access->isFeatureEnabled('PROJECT_EXECUTION.PROGRESS_MONITORING')) {
            throw ValidationException::withMessages(['feature' => 'Delay Monitoring is not enabled for this account.']);
        }

        return $project->delays()->create([
            ...$data,
            'logged_by' => $actor->id,
        ]);
    }
}
