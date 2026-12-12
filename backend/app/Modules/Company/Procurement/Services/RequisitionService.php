<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Services;

use App\Models\User;
use App\Modules\Company\Procurement\Models\MaterialRequest;
use App\Modules\Company\Procurement\Models\PurchaseRequisition;
use Illuminate\Validation\ValidationException;

final class RequisitionService
{
    public function createFromMaterialRequest(MaterialRequest $request, User $actor): PurchaseRequisition
    {
        if ($request->status !== 'approved') {
            throw ValidationException::withMessages([
                'material_request_id' => 'Only an approved material request can become a requisition.',
            ]);
        }

        $existing = PurchaseRequisition::query()->where('material_request_id', $request->id)->where('status', '!=', 'rejected')->first();
        if ($existing) {
            throw ValidationException::withMessages([
                'material_request_id' => "This material request already has requisition #{$existing->id} ({$existing->status}). Reject it first if it needs to be redone.",
            ]);
        }

        return PurchaseRequisition::query()->create([
            'project_id' => $request->project_id,
            'material_request_id' => $request->id,
            'status' => 'draft',
            'created_by' => $actor->id,
        ]);
    }

    public function approve(PurchaseRequisition $requisition): PurchaseRequisition
    {
        if ($requisition->status !== 'pending_approval') {
            throw ValidationException::withMessages(['status' => 'Only a requisition pending approval can be approved.']);
        }

        $requisition->update(['status' => 'approved']);

        return $requisition->fresh();
    }

    public function submitForApproval(PurchaseRequisition $requisition): PurchaseRequisition
    {
        if (! in_array($requisition->status, ['draft', 'rejected'], true)) {
            throw ValidationException::withMessages(['status' => "A {$requisition->status} requisition cannot be submitted again."]);
        }
        $requisition->update(['status' => 'pending_approval']);

        return $requisition->fresh();
    }
}
