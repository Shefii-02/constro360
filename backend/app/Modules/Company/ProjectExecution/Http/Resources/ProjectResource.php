<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Resources;

use App\Modules\Company\Shared\Services\FeatureAccessService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ProjectResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        /** @var FeatureAccessService $access */
        $access = app(FeatureAccessService::class);

        return [
            'id' => $this->id,
            'project_code' => $this->project_code,
            'name' => $this->name,
            'site_address' => $this->site_address,
            'start_date' => $this->start_date?->toDateString(),
            'end_date' => $this->end_date?->toDateString(),
            'status' => $this->status,
            'contract_value' => $this->contract_value,
            'budget_amount' => $this->whenLoaded('budget', fn () => $this->budget?->total_budget !== null ? (float) $this->budget->total_budget : null),
            'client' => $this->whenLoaded('client', fn () => [
                'id' => $this->client->id,
                'name' => $this->client->name,
            ]),
            'project_manager' => $this->whenLoaded('projectManager', fn () => $this->projectManager ? [
                'id' => $this->projectManager->id,
                'name' => $this->projectManager->name,
            ] : null),
            'team' => $this->whenLoaded('team', fn () => $this->team->map(fn ($t) => [
                'user_id' => $t->user_id,
                'name' => $t->user?->name,
                'role_in_project' => $t->role_in_project,
            ])),
            'budget' => $this->when(
                $access->isFeatureEnabled('PROJECT_EXECUTION.PROJECT_SETUP') && $this->relationLoaded('budget'),
                fn () => $this->budget ? ['id' => $this->budget->id, 'total_budget' => $this->budget->total_budget] : null
            ),
            'milestones' => $this->whenLoaded('milestones'),
            'tasks_count' => $this->whenCounted('tasks'),
            'issues_count' => $this->whenCounted('issues'),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
