<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Repositories\Contracts;

use App\Modules\Company\ProjectExecution\Models\Project;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ProjectRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function findOrFail(int $id): Project;

    public function create(array $data): Project;

    public function update(Project $project, array $data): Project;

    public function nextProjectCode(): string;
}
