<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ApprovalWorkflow\Support\ApprovalGate;
use App\Modules\Company\Procurement\Models\MaterialRequest;
use App\Modules\Company\Procurement\Models\PurchaseRequisition;
use App\Modules\Company\Procurement\Services\RequisitionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class RequisitionController extends Controller
{
    public function __construct(
        private readonly RequisitionService $service,
        private readonly ApprovalGate $approvals,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['material_request_id' => ['required', 'integer', 'exists:material_requests,id']]);
        $mr = MaterialRequest::query()->findOrFail($data['material_request_id']);

        $requisition = $this->service->createFromMaterialRequest($mr, $request->user());

        return response()->json($requisition, 201);
    }

    public function submit(Request $request, PurchaseRequisition $purchaseRequisition): JsonResponse
    {
        $requisition = $this->service->submitForApproval($purchaseRequisition);
        $requestId = $this->approvals->submitIfConfigured($request->user(), 'pr', $requisition->id);

        return response()->json($requisition->fresh()->setAttribute('approval_request_id', $requestId));
    }

    public function approve(PurchaseRequisition $purchaseRequisition): JsonResponse
    {
        $this->approvals->guard('pr', $purchaseRequisition->id);

        return response()->json($this->service->approve($purchaseRequisition));
    }
}
