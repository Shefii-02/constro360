<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Services;

use App\Models\User;
use App\Modules\Company\Procurement\DTOs\PurchaseOrderDTO;
use App\Modules\Company\Procurement\Models\PurchaseOrder;
use App\Modules\Company\Procurement\Models\PurchaseRequisition;
use App\Modules\Company\Procurement\Repositories\Contracts\PurchaseOrderRepositoryInterface;
use App\Modules\Company\Shared\Services\FeatureAccessService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class PurchaseOrderService
{
    public function __construct(
        private readonly PurchaseOrderRepositoryInterface $orders,
        private readonly FeatureAccessService $access,
    ) {}

    public function create(PurchaseOrderDTO $dto, User $actor): PurchaseOrder
    {
        $requisition = PurchaseRequisition::query()->findOrFail($dto->requisitionId);

        if ($requisition->status !== 'approved') {
            throw ValidationException::withMessages([
                'requisition_id' => 'Only an approved requisition can generate a purchase order.',
            ]);
        }

        if (empty($dto->items)) {
            throw ValidationException::withMessages(['items' => 'A purchase order must have at least one item.']);
        }

        $existing = PurchaseOrder::query()->where('requisition_id', $dto->requisitionId)->where('status', '!=', 'cancelled')->first();
        if ($existing) {
            throw ValidationException::withMessages([
                'requisition_id' => "This requisition already has purchase order {$existing->po_number} ({$existing->status}). Cancel it first to raise another.",
            ]);
        }

        return DB::transaction(function () use ($dto, $actor) {
            $po = $this->orders->create([
                'requisition_id' => $dto->requisitionId,
                'vendor_id' => $dto->vendorId,
                'po_number' => $this->orders->nextPoNumber(),
                'status' => 'draft',
                'total_amount' => $dto->totalAmount(),
                'created_by' => $actor->id,
            ]);

            $po->items()->createMany(array_map(fn ($item) => $item->toArray(), $dto->items));

            return $po->fresh('items');
        });
    }

    public function approve(PurchaseOrder $po, User $actor): PurchaseOrder
    {
        if (! $this->access->userHasPermission($actor, 'PROCUREMENT.PURCHASE_ORDERS.approve')) {
            throw ValidationException::withMessages(['approver' => 'You do not have permission to approve purchase orders.']);
        }

        return $this->orders->update($po, ['status' => 'sent', 'approved_by' => $actor->id]);
    }

    public function cancel(PurchaseOrder $po): PurchaseOrder
    {
        if ($po->status === 'completed') {
            throw ValidationException::withMessages(['status' => 'A completed purchase order cannot be cancelled.']);
        }

        return $this->orders->update($po, ['status' => 'cancelled']);
    }

    public function find(int $id): PurchaseOrder
    {
        return $this->orders->findOrFail($id);
    }

    public function list(array $filters)
    {
        return $this->orders->paginate($filters);
    }
}
