<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ApprovalWorkflow\DTOs\WorkflowDTO;
use App\Modules\Company\ApprovalWorkflow\Http\Requests\StoreWorkflowRequest;
use App\Modules\Company\ApprovalWorkflow\Http\Resources\WorkflowResource;
use App\Modules\Company\ApprovalWorkflow\Services\WorkflowConfigService;
use Illuminate\Http\JsonResponse;

final class WorkflowController extends Controller
{
    public function __construct(private readonly WorkflowConfigService $service) {}

    public function store(StoreWorkflowRequest $request): JsonResponse
    {
        $workflow = $this->service->define(WorkflowDTO::fromArray($request->validated()));

        return (new WorkflowResource($workflow))->response()->setStatusCode(201);
    }
}
