<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Repositories;

use App\Modules\Company\ProjectExecution\Models\Project;
use App\Modules\Company\ProjectExecution\Repositories\Contracts\ProjectRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class ProjectRepository implements ProjectRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator
    {
        return Project::query()
            ->with(['client', 'projectManager', 'budget'])
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when($filters['client_id'] ?? null, fn ($q, $id) => $q->where('client_id', $id))
            ->when($filters['project_manager_id'] ?? null, fn ($q, $id) => $q->where('project_manager_id', $id))
            ->when($filters['search'] ?? null, fn ($q, $search) => $q->where(function ($q2) use ($search) {
                $q2->where('name', 'like', "%{$search}%")->orWhere('project_code', 'like', "%{$search}%");
            }))
            ->latest('id')
            ->paginate($perPage);
    }

    public function findOrFail(int $id): Project
    {
        return Project::query()
            ->with(['client', 'projectManager', 'team.user', 'milestones', 'budget'])
            ->withCount(['tasks', 'issues'])
            ->findOrFail($id);
    }

    public function create(array $data): Project
    {
        return Project::query()->create($data);
    }

    public function update(Project $project, array $data): Project
    {
        $project->update($data);

        return $project->fresh(['client', 'projectManager', 'budget']);
    }

    public function nextProjectCode(): string
    {
        $year = date('Y');
        $count = Project::query()->where('project_code', 'like', "PRJ-{$year}-%")->count() + 1;

        return sprintf('PRJ-%s-%04d', $year, $count);
    }
}
