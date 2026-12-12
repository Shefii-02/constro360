<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Services;

use App\Models\User;
use App\Modules\Company\Warehouse\Models\StockReservation;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Goods receiving, goods dispatch and stock reservation.
 */
final class WarehouseOperationsService
{
    public function __construct(private readonly StockLedgerService $ledger) {}

    /**
     * @param  array<int, array{material_id:int, quantity:float, unit_cost?:float, bin_id?:int|null}>  $items
     */
    public function receive(int $warehouseId, array $items, User $actor, ?string $referenceType = null, ?int $referenceId = null, ?string $remarks = null): Collection
    {
        return DB::transaction(fn () => collect($items)->map(fn ($i) => $this->ledger->move(
            $warehouseId, (int) $i['material_id'], $i['bin_id'] ?? null, (float) $i['quantity'], 'receipt', $actor,
            unitCost: (float) ($i['unit_cost'] ?? 0),
            referenceType: $referenceType, referenceId: $referenceId, remarks: $remarks,
        )));
    }

    /**
     * @param  array<int, array{material_id:int, quantity:float, bin_id?:int|null}>  $items
     */
    public function dispatch(int $warehouseId, array $items, User $actor, ?int $projectId = null, ?string $remarks = null): Collection
    {
        return DB::transaction(fn () => collect($items)->map(fn ($i) => $this->ledger->move(
            $warehouseId, (int) $i['material_id'], $i['bin_id'] ?? null, -(float) $i['quantity'], 'dispatch', $actor,
            projectId: $projectId, remarks: $remarks,
        )));
    }

    public function adjust(int $warehouseId, int $materialId, ?int $binId, float $delta, string $reason, User $actor): void
    {
        DB::transaction(fn () => $this->ledger->move(
            $warehouseId, $materialId, $binId, $delta, 'adjustment', $actor, remarks: $reason, allowReserved: true,
        ));
    }

    public function reserve(array $data, User $actor): StockReservation
    {
        return DB::transaction(function () use ($data, $actor) {
            // Serialize reservations for the same stock so two requests can't both take the last units.
            DB::table('warehouse_stock')
                ->where('warehouse_id', $data['warehouse_id'])->where('material_id', $data['material_id'])
                ->lockForUpdate()->get();

            $available = $this->ledger->available((int) $data['warehouse_id'], (int) $data['material_id']);
            if ($available + 1e-9 < (float) $data['quantity']) {
                throw ValidationException::withMessages([
                    'quantity' => "Only {$available} available to reserve.",
                ]);
            }

            return StockReservation::query()->create($data + ['status' => 'active', 'reserved_by' => $actor->id]);
        });
    }

    public function release(StockReservation $reservation): StockReservation
    {
        $this->assertActive($reservation);
        $reservation->update(['status' => 'released']);

        return $reservation;
    }

    /**
     * Issues the reserved quantity to its project and closes the reservation.
     */
    public function fulfil(StockReservation $reservation, ?int $binId, User $actor): StockReservation
    {
        $this->assertActive($reservation);

        return DB::transaction(function () use ($reservation, $binId, $actor) {
            $this->ledger->move(
                $reservation->warehouse_id, $reservation->material_id, $binId, -$reservation->quantity, 'dispatch', $actor,
                referenceType: 'stock_reservation', referenceId: $reservation->id,
                projectId: $reservation->project_id, allowReserved: true,
            );
            $reservation->update(['status' => 'fulfilled']);

            return $reservation;
        });
    }

    private function assertActive(StockReservation $reservation): void
    {
        if ($reservation->status !== 'active') {
            throw ValidationException::withMessages(['status' => "Reservation is already {$reservation->status}."]);
        }
    }
}
