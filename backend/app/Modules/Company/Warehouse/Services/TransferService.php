<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Services;

use App\Models\User;
use App\Modules\Company\Warehouse\Models\WarehouseTransfer;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Inter-warehouse transfers: requested -> approved -> in_transit -> received
 * (or rejected / cancelled). Stock leaves the source on dispatch and lands
 * at the destination on receipt, carrying the source's average cost.
 */
final class TransferService
{
    public function __construct(private readonly StockLedgerService $ledger) {}

    /**
     * @param  array<int, array{material_id:int, quantity:float}>  $items
     */
    public function request(array $data, array $items, User $actor): WarehouseTransfer
    {
        if ((int) $data['from_warehouse_id'] === (int) $data['to_warehouse_id']) {
            throw ValidationException::withMessages(['to_warehouse_id' => 'Source and destination must differ.']);
        }

        return DB::transaction(function () use ($data, $items, $actor) {
            $seq = WarehouseTransfer::query()->whereYear('created_at', now()->year)->lockForUpdate()->count() + 1;
            $transfer = WarehouseTransfer::query()->create($data + [
                'transfer_no' => sprintf('WT-%d-%04d', now()->year, $seq),
                'status' => 'requested',
                'requested_by' => $actor->id,
            ]);
            $transfer->items()->createMany($items);

            return $transfer->load('items');
        });
    }

    public function approve(WarehouseTransfer $transfer, User $actor): WarehouseTransfer
    {
        $this->assertStatus($transfer, ['requested']);
        foreach ($transfer->items as $item) {
            $available = $this->ledger->available($transfer->from_warehouse_id, $item->material_id);
            if ($available + 1e-9 < $item->quantity) {
                throw ValidationException::withMessages([
                    'items' => "Material #{$item->material_id}: only {$available} available at source.",
                ]);
            }
        }
        $transfer->update(['status' => 'approved', 'approved_by' => $actor->id, 'approved_at' => now()]);

        return $transfer;
    }

    public function reject(WarehouseTransfer $transfer, User $actor, ?string $reason): WarehouseTransfer
    {
        $this->assertStatus($transfer, ['requested']);
        $transfer->update([
            'status' => 'rejected',
            'approved_by' => $actor->id,
            'approved_at' => now(),
            'remarks' => trim(($transfer->remarks ?? '')."\nRejected: ".($reason ?? '')),
        ]);

        return $transfer;
    }

    public function dispatch(WarehouseTransfer $transfer, User $actor, ?string $vehicleNo): WarehouseTransfer
    {
        $this->assertStatus($transfer, ['approved']);

        return DB::transaction(function () use ($transfer, $actor, $vehicleNo) {
            foreach ($transfer->items as $item) {
                $movement = $this->ledger->move(
                    $transfer->from_warehouse_id, $item->material_id, $this->binWithStock($transfer->from_warehouse_id, $item->material_id, $item->quantity),
                    -$item->quantity, 'transfer_out', $actor,
                    referenceType: 'warehouse_transfer', referenceId: $transfer->id,
                );
                $item->update(['unit_cost' => $movement->unit_cost]);
            }
            $transfer->update(['status' => 'in_transit', 'dispatched_at' => now(), 'vehicle_no' => $vehicleNo ?? $transfer->vehicle_no]);

            return $transfer->fresh('items');
        });
    }

    /**
     * @param  array<int, float>  $receivedByItemId  item id => quantity actually received (defaults to full)
     */
    public function receive(WarehouseTransfer $transfer, array $receivedByItemId, User $actor, ?int $binId = null): WarehouseTransfer
    {
        $this->assertStatus($transfer, ['in_transit']);

        return DB::transaction(function () use ($transfer, $receivedByItemId, $actor, $binId) {
            foreach ($transfer->items as $item) {
                $received = (float) ($receivedByItemId[$item->id] ?? $item->quantity);
                if ($received < 0 || $received > $item->quantity + 1e-9) {
                    throw ValidationException::withMessages([
                        'received' => "Received quantity for item #{$item->id} must be between 0 and {$item->quantity}.",
                    ]);
                }
                if ($received > 0) {
                    $this->ledger->move(
                        $transfer->to_warehouse_id, $item->material_id, $binId, $received, 'transfer_in', $actor,
                        unitCost: $item->unit_cost, referenceType: 'warehouse_transfer', referenceId: $transfer->id,
                        remarks: $received < $item->quantity ? 'Short receipt: '.($item->quantity - $received).' lost in transit' : null,
                    );
                }
                $item->update(['received_quantity' => $received]);
            }
            $transfer->update(['status' => 'received', 'received_at' => now()]);

            return $transfer->fresh('items');
        });
    }

    public function cancel(WarehouseTransfer $transfer): WarehouseTransfer
    {
        $this->assertStatus($transfer, ['requested', 'approved']);
        $transfer->update(['status' => 'cancelled']);

        return $transfer;
    }

    /** Picks the stock row (bin) that can cover the quantity, preferring unbinned stock. */
    private function binWithStock(int $warehouseId, int $materialId, float $qty): ?int
    {
        $row = DB::table('warehouse_stock')
            ->where('warehouse_id', $warehouseId)->where('material_id', $materialId)
            ->where('quantity', '>=', $qty)
            ->orderByRaw('bin_id is not null')->orderByDesc('quantity')
            ->first();

        if (! $row) {
            throw ValidationException::withMessages([
                'items' => "No single location in warehouse #{$warehouseId} holds {$qty} of material #{$materialId}.",
            ]);
        }

        return $row->bin_id;
    }

    private function assertStatus(WarehouseTransfer $transfer, array $allowed): void
    {
        if (! in_array($transfer->status, $allowed, true)) {
            throw ValidationException::withMessages([
                'status' => "Transfer is '{$transfer->status}'; expected ".implode(' or ', $allowed).'.',
            ]);
        }
    }
}
