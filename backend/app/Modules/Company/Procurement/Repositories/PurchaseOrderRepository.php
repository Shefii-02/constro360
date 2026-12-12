<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Repositories;

use App\Modules\Company\Procurement\Models\PurchaseOrder;
use App\Modules\Company\Procurement\Repositories\Contracts\PurchaseOrderRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class PurchaseOrderRepository implements PurchaseOrderRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator
    {
        return PurchaseOrder::query()
            ->with(['vendor', 'requisition'])
            ->when($filters['vendor_id'] ?? null, fn ($q, $id) => $q->where('vendor_id', $id))
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->latest('id')
            ->paginate($perPage);
    }

    public function findOrFail(int $id): PurchaseOrder
    {
        return PurchaseOrder::query()->with(['vendor', 'requisition', 'items.material', 'goodsReceiptNotes.items'])->findOrFail($id);
    }

    public function create(array $data): PurchaseOrder
    {
        return PurchaseOrder::query()->create($data);
    }

    public function update(PurchaseOrder $po, array $data): PurchaseOrder
    {
        $po->update($data);

        return $po->fresh(['vendor', 'items']);
    }

    public function nextPoNumber(): string
    {
        $year = date('Y');
        $count = PurchaseOrder::query()->where('po_number', 'like', "PO-{$year}-%")->count() + 1;

        return sprintf('PO-%s-%04d', $year, $count);
    }
}
