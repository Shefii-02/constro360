<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Services;

use App\Modules\Company\ProjectExecution\DTOs\TaskDTO;
use App\Modules\Company\ProjectExecution\Models\Task;
use App\Modules\Company\ProjectExecution\Repositories\Contracts\TaskRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class TaskService
{
    public function __construct(private readonly TaskRepositoryInterface $tasks) {}

    public function list(array $filters): LengthAwarePaginator
    {
        return $this->tasks->paginate($filters);
    }

    public function create(TaskDTO $dto): Task
    {
        return $this->tasks->create($dto->toArray());
    }

    public function updateStatus(Task $task, string $status): Task
    {
        return $this->tasks->update($task, ['status' => $status]);
    }
}
