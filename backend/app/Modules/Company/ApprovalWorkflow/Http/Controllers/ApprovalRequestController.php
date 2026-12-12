<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ApprovalWorkflow\DTOs\ApprovalActionDTO;
use App\Modules\Company\ApprovalWorkflow\Http\Requests\StoreApprovalActionRequest;
use App\Modules\Company\ApprovalWorkflow\Http\Requests\StoreApprovalRequestRequest;
use App\Modules\Company\ApprovalWorkflow\Http\Resources\ApprovalRequestResource;
use App\Modules\Company\ApprovalWorkflow\Models\ApprovalRequest;
use App\Modules\Company\ApprovalWorkflow\Models\ApprovalWorkflow;
use App\Modules\Company\ApprovalWorkflow\Services\ApprovalRequestService;
use Illuminate\Http\JsonResponse;

final class ApprovalRequestController extends Controller
{
    public function __construct(private readonly ApprovalRequestService $service) {}

    public function store(StoreApprovalRequestRequest $request): JsonResponse
    {
        $workflow = ApprovalWorkflow::query()->findOrFail($request->validated('workflow_id'));

        $approvalRequest = $this->service->submit(
            $workflow,
            $request->validated('reference_type'),
            (int) $request->validated('reference_id'),
            $request->user()
        );

        return (new ApprovalRequestResource($approvalRequest))->response()->setStatusCode(201);
    }

    public function act(StoreApprovalActionRequest $request, ApprovalRequest $approvalRequest): ApprovalRequestResource
    {
        $updated = $this->service->act(
            $approvalRequest,
            $request->user(),
            ApprovalActionDTO::fromArray($request->validated())
        );

        return new ApprovalRequestResource($updated);
    }
}
