<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Repositories\Contracts;

use App\Modules\Company\Labour\Models\SkillCategory;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface SkillCategoryRepositoryInterface
{
    public function paginate(
        array $filters,
        int $perPage = 20
    ): LengthAwarePaginator;

    public function findOrFail(int $id): SkillCategory;

    public function create(array $data): SkillCategory;

    public function update(
        int $id,
        array $data
    ): SkillCategory;

    public function delete(int $id): bool;
}
