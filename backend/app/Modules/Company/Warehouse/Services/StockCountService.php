<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Services;

use App\Models\User;
use App\Modules\Company\Warehouse\Models\StockCount;
use App\Modules\Company\Warehouse\Models\WarehouseStock;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Physical stock verification: snapshot system quantities, record counted
 * quantities, then post — which writes one adjustment per variance.
 */
final class StockCountService
{
    public function __construct(private readonly StockLedgerService $ledger) {}

    public function start(int $warehouseId, string $countDate, User $actor, ?string $remarks = null): StockCount
    {
        return DB::transaction(function () use ($warehouseId, $countDate, $actor, $remarks) {
            $count = StockCount::query()->create([
                'warehouse_id' => $warehouseId,
                'count_date' => $countDate,
                'status' => 'draft',
                'counted_by' => $actor->id,
                'remarks' => $remarks,
            ]);

            $rows = WarehouseStock::query()->where('warehouse_id', $warehouseId)->where('quantity', '>', 0)->get();
            $count->items()->createMany($rows->map(fn ($s) => [
                'material_id' => $s->material_id,
                'bin_id' => $s->bin_id,
                'system_quantity' => $s->quantity,
                'counted_quantity' => $s->quantity,
            ])->all());

            return $count->load('items.material');
        });
    }

    /**
     * @param  array<int, float>  $countedByItemId
     */
    public function record(StockCount $count, array $countedByItemId): StockCount
    {
        $this->assertDraft($count);
        foreach ($count->items as $item) {
            if (array_key_exists($item->id, $countedByItemId)) {
                $item->update(['counted_quantity' => max(0, (float) $countedByItemId[$item->id])]);
            }
        }

        return $count->fresh('items.material');
    }

    public function post(StockCount $count, User $actor): StockCount
    {
        $this->assertDraft($count);

        return DB::transaction(function () use ($count, $actor) {
            foreach ($count->items as $item) {
                // Re-read live stock: movements may have happened since the snapshot.
                $live = (float) WarehouseStock::query()
                    ->where('warehouse_id', $count->warehouse_id)->where('material_id', $item->material_id)
                    ->when($item->bin_id, fn ($q) => $q->where('bin_id', $item->bin_id), fn ($q) => $q->whereNull('bin_id'))
                    ->value('quantity');
                $delta = round($item->counted_quantity - $live, 3);
                if ($delta != 0.0) {
                    $this->ledger->move(
                        $count->warehouse_id, $item->material_id, $item->bin_id, $delta, 'adjustment', $actor,
                        referenceType: 'stock_count', referenceId: $count->id,
                        remarks: "Stock count #{$count->id} reconciliation", allowReserved: true,
                    );
                }
            }
            $count->update(['status' => 'posted', 'posted_at' => now()]);

            return $count->fresh('items.material');
        });
    }

    private function assertDraft(StockCount $count): void
    {
        if ($count->status !== 'draft') {
            throw ValidationException::withMessages(['status' => 'This stock count is already posted.']);
        }
    }
}
