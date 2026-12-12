<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Repositories\Contracts;

use App\Modules\Company\ProjectExecution\Models\Task;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface TaskRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function create(array $data): Task;

    public function update(Task $task, array $data): Task;
}
