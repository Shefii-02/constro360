<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Services;

use App\Models\User;
use App\Modules\Company\Inventory\DTOs\StockTransactionDTO;
use App\Modules\Company\Inventory\Services\InventoryService;
use App\Modules\Company\Procurement\DTOs\GrnDTO;
use App\Modules\Company\Procurement\Models\GoodsReceiptNote;
use App\Modules\Company\Procurement\Models\MaterialRequest;
use App\Modules\Company\Procurement\Models\PoItem;
use App\Modules\Company\Procurement\Models\PurchaseOrder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The point where Procurement hands off to Inventory. Recording a GRN
 * doesn't just create paperwork — every accepted quantity is pushed
 * through InventoryService::recordTransaction() (type: receipt) so
 * site_inventory.quantity_on_hand actually increases. This only works
 * because Inventory was built first; that's why module build order
 * mattered here, not just for foreign keys.
 */
final class GrnService
{
    public function __construct(private readonly InventoryService $inventory) {}

    public function receive(GrnDTO $dto, User $actor): GoodsReceiptNote
    {
        $po = PurchaseOrder::query()->with('requisition')->findOrFail($dto->poId);

        if (! in_array($po->status, ['sent', 'acknowledged', 'partially_received'], true)) {
            throw ValidationException::withMessages(['po_id' => 'This purchase order is not open for goods receipt.']);
        }

        if (empty($dto->items)) {
            throw ValidationException::withMessages(['items' => 'A GRN must have at least one item.']);
        }

        $this->assertQuantitiesAreSane($po, $dto);

        return DB::transaction(function () use ($po, $dto, $actor) {
            $grn = GoodsReceiptNote::query()->create([
                'po_id' => $po->id,
                'grn_number' => $this->nextGrnNumber(),
                'received_date' => $dto->receivedDate ?? now()->toDateString(),
                'received_by' => $actor->id,
            ]);

            foreach ($dto->items as $itemDto) {
                $poItem = PoItem::query()->findOrFail($itemDto->poItemId);

                $grn->items()->create([
                    'po_item_id' => $poItem->id,
                    'received_qty' => $itemDto->receivedQty,
                    'accepted_qty' => $itemDto->acceptedQty,
                    'rejected_qty' => $itemDto->rejectedQty,
                ]);

                if ($itemDto->acceptedQty > 0) {
                    $this->inventory->recordTransaction(
                        new StockTransactionDTO(
                            projectId: $po->requisition->project_id,
                            materialId: $poItem->material_id,
                            type: 'receipt',
                            quantity: $itemDto->acceptedQty,
                            referenceType: 'grn',
                            referenceId: $grn->id,
                        ),
                        $actor
                    );
                }
            }

            $this->maybeCompletePo($po->refresh());

            return $grn->fresh('items');
        });
    }

    /**
     * Marks the PO completed once every line item's cumulative accepted
     * quantity meets or exceeds what was ordered.
     */
    private function maybeCompletePo(PurchaseOrder $po): void
    {
        $fullyReceived = $po->items->every(
            fn (PoItem $item) => $po->totalReceivedFor($item->id) >= (float) $item->quantity
        );

        if (! $fullyReceived) {
            // Some goods are in but not all: say so instead of leaving the PO as "sent".
            if (in_array($po->status, ['sent', 'acknowledged'], true)) {
                $po->update(['status' => 'partially_received']);
            }

            return;
        }

        {
            $po->update(['status' => 'completed']);

            // Goods are all in: the originating material request is fulfilled.
            $mrId = $po->requisition?->material_request_id;
            if ($mrId) {
                MaterialRequest::query()->whereKey($mrId)->where('status', 'approved')->update(['status' => 'fulfilled']);
            }
        }
    }

    /**
     * A delivery can't bring in more than was ordered (counting what earlier deliveries
     * already took), can't mix up lines from another PO, and accepted + rejected can't
     * exceed what arrived.
     */
    private function assertQuantitiesAreSane(PurchaseOrder $po, GrnDTO $dto): void
    {
        $errors = [];
        $thisGrn = [];

        foreach ($dto->items as $i => $line) {
            $poItem = PoItem::query()->find($line->poItemId);
            if (! $poItem || (int) $poItem->po_id !== (int) $po->id) {
                $errors["items.$i.po_item_id"] = 'This line does not belong to the selected purchase order.';
                continue;
            }
            if ($line->acceptedQty + $line->rejectedQty > $line->receivedQty + 0.0005) {
                $errors["items.$i.accepted_qty"] = 'Accepted plus rejected cannot be more than received.';
            }
            $thisGrn[$poItem->id] = ($thisGrn[$poItem->id] ?? 0) + $line->acceptedQty;

            $already = $po->totalReceivedFor($poItem->id);
            $remaining = round((float) $poItem->quantity - $already, 3);
            if ($thisGrn[$poItem->id] > $remaining + 0.0005) {
                $errors["items.$i.accepted_qty"] = $remaining <= 0
                    ? 'This item has already been fully received.'
                    : "Only {$remaining} still to receive on this item (ordered {$poItem->quantity}, received {$already}).";
            }
        }

        if ($errors) {
            throw ValidationException::withMessages($errors);
        }
    }

    private function nextGrnNumber(): string
    {
        $year = date('Y');
        $count = GoodsReceiptNote::query()->where('grn_number', 'like', "GRN-{$year}-%")->count() + 1;

        return sprintf('GRN-%s-%04d', $year, $count);
    }
}
