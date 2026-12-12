<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Services;

use App\Models\User;
use App\Modules\Company\Warehouse\Models\StockReservation;
use App\Modules\Company\Warehouse\Models\WarehouseBin;
use App\Modules\Company\Warehouse\Models\WarehouseMovement;
use App\Modules\Company\Warehouse\Models\WarehouseStock;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The only writer of warehouse_stock. Every quantity change goes through
 * move(), which locks the stock row, keeps a weighted-average unit cost on
 * inbound moves, refuses to dispatch reserved or non-existent stock, and
 * appends an immutable row to warehouse_movements.
 *
 * Callers must already be inside a DB transaction.
 */
final class StockLedgerService
{
    public function move(
        int $warehouseId,
        int $materialId,
        ?int $binId,
        float $delta,
        string $type,
        User $actor,
        float $unitCost = 0,
        ?string $referenceType = null,
        ?int $referenceId = null,
        ?int $projectId = null,
        ?string $remarks = null,
        bool $allowReserved = false,
    ): WarehouseMovement {
        if (DB::transactionLevel() === 0) {
            throw new \LogicException('StockLedgerService::move must run inside a transaction.');
        }
        if ($delta == 0.0) {
            throw ValidationException::withMessages(['quantity' => 'Quantity must not be zero.']);
        }

        if ($binId !== null) {
            $bin = WarehouseBin::query()->whereKey($binId)->where('warehouse_id', $warehouseId)->first();
            if (! $bin) {
                throw ValidationException::withMessages(['bin_id' => 'Bin does not belong to this warehouse.']);
            }
        }

        $stock = WarehouseStock::query()
            ->where('warehouse_id', $warehouseId)
            ->where('material_id', $materialId)
            ->when($binId, fn ($q) => $q->where('bin_id', $binId), fn ($q) => $q->whereNull('bin_id'))
            ->lockForUpdate()
            ->first()
            ?? new WarehouseStock([
                'warehouse_id' => $warehouseId,
                'material_id' => $materialId,
                'bin_id' => $binId,
                'quantity' => 0,
                'avg_unit_cost' => 0,
            ]);

        if ($delta < 0) {
            $out = -$delta;
            if ($stock->quantity + 1e-9 < $out) {
                throw ValidationException::withMessages([
                    'quantity' => "Only {$stock->quantity} in stock at this location; cannot take out {$out}.",
                ]);
            }
            if (! $allowReserved) {
                $available = $this->available($warehouseId, $materialId);
                if ($available + 1e-9 < $out) {
                    throw ValidationException::withMessages([
                        'quantity' => "Only {$available} available (the rest is reserved); cannot take out {$out}.",
                    ]);
                }
            }
            $unitCost = $stock->avg_unit_cost;
        } else {
            if (isset($bin) && $bin->capacity !== null) {
                $binTotal = (float) WarehouseStock::query()->where('bin_id', $binId)->sum('quantity');
                if ($binTotal + $delta > $bin->capacity + 1e-9) {
                    throw ValidationException::withMessages([
                        'bin_id' => "Bin {$bin->code} holds {$binTotal} of {$bin->capacity}; no room for {$delta} more.",
                    ]);
                }
            }
            $newQty = $stock->quantity + $delta;
            $stock->avg_unit_cost = $newQty > 0
                ? round(($stock->quantity * $stock->avg_unit_cost + $delta * $unitCost) / $newQty, 2)
                : $unitCost;
        }

        $stock->quantity = round($stock->quantity + $delta, 3);
        $stock->last_movement_at = now();
        $stock->save();

        return WarehouseMovement::query()->create([
            'warehouse_id' => $warehouseId,
            'material_id' => $materialId,
            'bin_id' => $binId,
            'type' => $type,
            'quantity' => $delta,
            'unit_cost' => $unitCost,
            'balance_after' => $stock->quantity,
            'reference_type' => $referenceType,
            'reference_id' => $referenceId,
            'project_id' => $projectId,
            'remarks' => $remarks,
            'moved_by' => $actor->id,
            'moved_at' => now(),
        ]);
    }

    public function onHand(int $warehouseId, int $materialId): float
    {
        return (float) WarehouseStock::query()
            ->where('warehouse_id', $warehouseId)->where('material_id', $materialId)->sum('quantity');
    }

    public function reserved(int $warehouseId, int $materialId): float
    {
        return (float) StockReservation::query()
            ->where('warehouse_id', $warehouseId)->where('material_id', $materialId)
            ->where('status', 'active')->sum('quantity');
    }

    public function available(int $warehouseId, int $materialId): float
    {
        return round($this->onHand($warehouseId, $materialId) - $this->reserved($warehouseId, $materialId), 3);
    }
}
