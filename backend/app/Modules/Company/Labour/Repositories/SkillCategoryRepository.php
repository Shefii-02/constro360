<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Repositories;

use App\Modules\Company\Labour\Models\SkillCategory;
use App\Modules\Company\Labour\Repositories\Contracts\SkillCategoryRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class SkillCategoryRepository implements SkillCategoryRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator
    {
        return SkillCategory::query()
            ->when(
                $filters['job_type'] ?? null,
                fn ($q, $jobType) => $q->where('job_type', $jobType)
            )
            ->when(
                $filters['search'] ?? null,
                fn ($q, $search) => $q->where(function ($q2) use ($search) {
                    $q2->where('name', 'like', "%{$search}%")
                        ->orWhere('job_type', 'like', "%{$search}%");
                })
            )
            ->orderBy('job_type')
            ->orderBy('name')
            ->paginate($perPage);
    }

    public function findOrFail(int $id): SkillCategory
    {
        return SkillCategory::query()->findOrFail($id);
    }

    public function create(array $data): SkillCategory
    {
        return SkillCategory::query()->create($data);
    }

    public function update(int $id, array $data): SkillCategory
    {
        $category = $this->findOrFail($id);

        $category->update($data);

        return $category->refresh();
    }

    public function delete(int $id): bool
    {
        $category = $this->findOrFail($id);

        return (bool) $category->delete();
    }
}
