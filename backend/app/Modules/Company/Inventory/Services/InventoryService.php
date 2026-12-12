<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Services;

use App\Models\User;
use App\Modules\Company\Inventory\DTOs\StockTransactionDTO;
use App\Modules\Company\Inventory\Models\SiteInventory;
use App\Modules\Company\Inventory\Models\StockTransaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The single place that mutates `site_inventory.quantity_on_hand` — every
 * stock movement (receipt from a GRN, site consumption, either leg of a
 * transfer) goes through recordTransaction() so the running balance can
 * never drift from the transaction log. Direct writes to site_inventory
 * outside this service would break that guarantee.
 */
final class InventoryService
{
    private const INBOUND_TYPES = ['receipt'];  // increases quantity_on_hand
    private const OUTBOUND_TYPES = ['consumption']; // decreases quantity_on_hand

    public function recordTransaction(StockTransactionDTO $dto, ?User $actor = null, string $direction = 'in'): StockTransaction
    {
        return DB::transaction(function () use ($dto, $actor, $direction) {
            $inventory = SiteInventory::query()->firstOrCreate(
                ['project_id' => $dto->projectId, 'material_id' => $dto->materialId],
                ['quantity_on_hand' => 0]
            );

            $isInbound = in_array($dto->type, self::INBOUND_TYPES, true)
                || ($dto->type === 'transfer' && $direction === 'in');

            if ($isInbound) {
                $inventory->increment('quantity_on_hand', $dto->quantity);
            } else {
                if ($inventory->quantity_on_hand < $dto->quantity) {
                    throw ValidationException::withMessages([
                        'quantity' => "Insufficient stock: {$inventory->quantity_on_hand} on hand, {$dto->quantity} requested.",
                    ]);
                }
                $inventory->decrement('quantity_on_hand', $dto->quantity);
            }

            $inventory->update(['last_updated' => now()]);

            return StockTransaction::query()->create([
                'project_id' => $dto->projectId,
                'material_id' => $dto->materialId,
                'type' => $dto->type,
                'quantity' => $dto->quantity,
                'reference_type' => $dto->referenceType,
                'reference_id' => $dto->referenceId,
                'transacted_at' => now(),
                'transacted_by' => $actor?->id,
            ]);
        });
    }

    public function checkReorderAlert(int $projectId, int $materialId): bool
    {
        $inventory = SiteInventory::query()
            ->with('material')
            ->where('project_id', $projectId)
            ->where('material_id', $materialId)
            ->first();

        return $inventory?->isBelowReorderLevel() ?? false;
    }
}
