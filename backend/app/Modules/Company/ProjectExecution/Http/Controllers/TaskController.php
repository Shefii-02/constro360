<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ProjectExecution\DTOs\TaskDTO;
use App\Modules\Company\ProjectExecution\Http\Requests\StoreTaskRequest;
use App\Modules\Company\ProjectExecution\Http\Resources\TaskResource;
use App\Modules\Company\ProjectExecution\Models\Task;
use App\Modules\Company\ProjectExecution\Services\TaskService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class TaskController extends Controller
{
    public function __construct(private readonly TaskService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return TaskResource::collection(
            $this->service->list($request->only(['project_id', 'assigned_to', 'status']))
        );
    }

    public function store(StoreTaskRequest $request): JsonResponse
    {
        $task = $this->service->create(TaskDTO::fromArray($request->validated()));

        return (new TaskResource($task))->response()->setStatusCode(201);
    }

    public function updateStatus(Request $request, Task $task): TaskResource
    {
        $data = $request->validate(['status' => ['required', 'in:in_progress,completed,cancelled']]);

        return new TaskResource($this->service->updateStatus($task, $data['status']));
    }
}
