<?php

declare(strict_types=1);

namespace App\Modules\Company\Analytics\Services;

use App\Modules\Company\Inventory\Models\MaterialMaster;
use App\Modules\Company\Inventory\Models\SiteInventory;
use App\Modules\Company\Inventory\Models\StockTransaction;
use Illuminate\Support\Facades\DB;

final class InventoryAnalyticsService
{
    /**
     * Turnover = total consumed / average on-hand, over the given window.
     * A higher ratio means material moves through site faster relative to
     * what's typically held — the standard inventory-turnover definition,
     * applied per material per project.
     */
    public function turnover(int $projectId, string $fromDate, string $toDate): array
    {
        $consumed = StockTransaction::query()
            ->where('project_id', $projectId)
            ->where('type', 'consumption')
            ->whereBetween('transacted_at', [$fromDate, $toDate])
            ->select('material_id', DB::raw('SUM(quantity) as total_consumed'))
            ->groupBy('material_id')
            ->get()
            ->keyBy('material_id');

        $onHand = SiteInventory::query()
            ->where('project_id', $projectId)
            ->get()
            ->keyBy('material_id');

        return $onHand->map(function (SiteInventory $inv, $materialId) use ($consumed) {
            $consumedQty = (float) ($consumed[$materialId]->total_consumed ?? 0);
            $avgOnHand = (float) $inv->quantity_on_hand ?: 1; // avoid div-by-zero

            return [
                'material_id' => $materialId,
                'consumed' => $consumedQty,
                'current_on_hand' => (float) $inv->quantity_on_hand,
                'turnover_ratio' => round($consumedQty / $avgOnHand, 2),
            ];
        })->values()->all();
    }

    public function reorderAlerts(int $projectId): array
    {
        return SiteInventory::query()
            ->with('material')
            ->where('project_id', $projectId)
            ->get()
            ->filter(fn (SiteInventory $inv) => $inv->isBelowReorderLevel())
            ->map(fn (SiteInventory $inv) => [
                'material_id' => $inv->material_id,
                'material_name' => $inv->material->name,
                'quantity_on_hand' => (float) $inv->quantity_on_hand,
                'reorder_level' => (float) $inv->material->reorder_level,
            ])
            ->values()
            ->all();
    }

    public function slowMovingStock(int $projectId, int $daysThreshold = 90): array
    {
        $cutoff = now()->subDays($daysThreshold);

        $recentlyMoved = StockTransaction::query()
            ->where('project_id', $projectId)
            ->where('transacted_at', '>=', $cutoff)
            ->pluck('material_id')
            ->unique();

        return SiteInventory::query()
            ->with('material')
            ->where('project_id', $projectId)
            ->where('quantity_on_hand', '>', 0)
            ->whereNotIn('material_id', $recentlyMoved)
            ->get()
            ->map(fn (SiteInventory $inv) => [
                'material_id' => $inv->material_id,
                'material_name' => $inv->material->name,
                'quantity_on_hand' => (float) $inv->quantity_on_hand,
                'last_updated' => $inv->last_updated?->toDateString(),
            ])
            ->values()
            ->all();
    }
}
