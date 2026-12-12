<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Services;

use App\Modules\Company\Labour\DTOs\SkillCategoryDTO;
use App\Modules\Company\Labour\Models\SkillCategory;
use App\Modules\Company\Labour\Repositories\Contracts\SkillCategoryRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class SkillCategoryService
{
    public function __construct(
        private readonly SkillCategoryRepositoryInterface $repository
    ) {}

    public function list(array $filters): LengthAwarePaginator
    {
        return $this->repository->paginate($filters);
    }

    public function find(int $id): SkillCategory
    {
        return $this->repository->findOrFail($id);
    }

    public function create(
        SkillCategoryDTO $dto
    ): SkillCategory {
        return $this->repository->create(
            $dto->toArray()
        );
    }

    public function update(
        int $id,
        SkillCategoryDTO $dto
    ): SkillCategory {
        return $this->repository->update(
            $id,
            $dto->toArray()
        );
    }

    public function delete(int $id): void
    {
        $this->repository->delete($id);
    }
}
