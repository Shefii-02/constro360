<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Services;

use App\Modules\Company\Estimation\Models\Budget;
use App\Modules\Company\ProjectExecution\DTOs\ProjectDTO;
use App\Modules\Company\ProjectExecution\Models\Project;
use App\Modules\Company\ProjectExecution\Repositories\Contracts\ProjectRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class ProjectService
{
    public function __construct(private readonly ProjectRepositoryInterface $projects) {}

    public function list(array $filters): LengthAwarePaginator
    {
        return $this->projects->paginate($filters);
    }

    public function find(int $id): Project
    {
        return $this->projects->findOrFail($id);
    }

    public function create(ProjectDTO $dto): Project
    {
        $data = $dto->toArray();
        $data['project_code'] = $this->projects->nextProjectCode();
        $data['status'] = $data['status'] ?? 'planning';

        return DB::transaction(function () use ($data, $dto) {
            $project = $this->projects->create($data);
            if ($dto->budgetAmount !== null) {
                $this->saveBudget($project, $dto->budgetAmount);
            }

            return $project->load('budget');
        });
    }

    public function update(Project $project, array $data): Project
    {
        // `budget` here is only a request alias; never a column.
        return DB::transaction(function () use ($project, $data) {
            $updated = $this->projects->update($project, array_intersect_key($data, array_flip([
                'name', 'site_address', 'start_date', 'end_date', 'budget_id', 'project_manager_id', 'contract_value',
            ])));
            if (array_key_exists('budget', $data) && $data['budget'] !== null) {
                $this->saveBudget($updated, (float) $data['budget']);
            }

            return $updated->load('budget');
        });
    }

    /** The project budget lives in `budgets`; create it on first save, update it after. */
    private function saveBudget(Project $project, float $amount): void
    {
        if ($project->budget_id && ($budget = Budget::find($project->budget_id))) {
            $budget->update(['total_budget' => $amount]);

            return;
        }

        $budget = Budget::create(['project_id' => $project->id, 'total_budget' => $amount]);
        $project->update(['budget_id' => $budget->id]);
    }

    /** Soft-deletes a project, unless financial records are tied to it. */
    public function delete(Project $project): void
    {
        if (DB::table('invoices')->where('project_id', $project->id)->whereNull('deleted_at')->exists()) {
            throw ValidationException::withMessages([
                'project' => 'This project has invoices and cannot be deleted. Cancel it instead.',
            ]);
        }

        $project->delete();
    }

    public function updateStatus(Project $project, string $newStatus): Project
    {
        $allowed = Project::STATUS_FLOW[$project->status] ?? [];

        if (! in_array($newStatus, $allowed, true)) {
            throw ValidationException::withMessages([
                'status' => "Cannot move a project from '{$project->status}' to '{$newStatus}'.",
            ]);
        }

        return $this->projects->update($project, ['status' => $newStatus]);
    }

    public function assignTeamMember(Project $project, int $userId, ?string $roleInProject): void
    {
        $project->team()->firstOrCreate(
            ['user_id' => $userId],
            ['role_in_project' => $roleInProject]
        );
    }

    public function removeTeamMember(Project $project, int $userId): void
    {
        $project->team()->where('user_id', $userId)->delete();
    }
}
