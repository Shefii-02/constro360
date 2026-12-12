<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Services;

use App\Modules\Company\Warehouse\Models\Warehouse;
use App\Modules\Company\Warehouse\Models\WarehouseMovement;
use App\Modules\Company\Warehouse\Models\WarehouseStock;
use App\Modules\Company\Warehouse\Models\WarehouseTransfer;
use Illuminate\Support\Facades\DB;

final class WarehouseReportService
{
    /**
     * KPIs per warehouse (or for one warehouse): stock value, SKUs, bin
     * utilization, 30-day throughput, open transfers.
     */
    public function kpis(?int $warehouseId = null): array
    {
        $since = now()->subDays(30);

        return Warehouse::query()
            ->when($warehouseId, fn ($q) => $q->whereKey($warehouseId))
            ->where('is_active', true)
            ->orderBy('type')->orderBy('name')
            ->get()
            ->map(function (Warehouse $w) use ($since) {
                $stock = WarehouseStock::query()->where('warehouse_id', $w->id)->where('quantity', '>', 0);
                $capacity = (float) $w->bins()->where('is_active', true)->sum('capacity');
                $binned = (float) WarehouseStock::query()->where('warehouse_id', $w->id)->whereNotNull('bin_id')->sum('quantity');
                $moves = WarehouseMovement::query()->where('warehouse_id', $w->id)->where('moved_at', '>=', $since);

                return [
                    'warehouse_id' => $w->id,
                    'code' => $w->code,
                    'name' => $w->name,
                    'type' => $w->type,
                    'stock_value' => round((float) (clone $stock)->sum(DB::raw('quantity * avg_unit_cost')), 2),
                    'sku_count' => (clone $stock)->distinct('material_id')->count('material_id'),
                    'bin_count' => $w->bins()->count(),
                    'utilization_percent' => $capacity > 0 ? round($binned / $capacity * 100, 1) : null,
                    'inbound_30d' => round((float) (clone $moves)->where('quantity', '>', 0)->sum('quantity'), 3),
                    'outbound_30d' => round((float) -(clone $moves)->where('quantity', '<', 0)->sum('quantity'), 3),
                    'movements_30d' => (clone $moves)->count(),
                    'open_transfers' => WarehouseTransfer::query()
                        ->whereIn('status', ['requested', 'approved', 'in_transit'])
                        ->where(fn ($q) => $q->where('from_warehouse_id', $w->id)->orWhere('to_warehouse_id', $w->id))
                        ->count(),
                ];
            })
            ->all();
    }

    /**
     * Materials whose total stock across all warehouses is at/below the
     * material master's reorder level.
     */
    public function reorderAlerts(): array
    {
        return DB::table('material_master as m')
            ->leftJoin('warehouse_stock as s', 's.material_id', '=', 'm.id')
            ->whereNull('m.deleted_at')
            ->where('m.reorder_level', '>', 0)
            ->groupBy('m.id', 'm.code', 'm.name', 'm.unit', 'm.reorder_level')
            ->havingRaw('COALESCE(SUM(s.quantity), 0) <= m.reorder_level')
            ->selectRaw('m.id as material_id, m.code, m.name, m.unit, m.reorder_level, COALESCE(SUM(s.quantity), 0) as on_hand')
            ->orderBy('m.name')
            ->get()
            ->map(fn ($r) => (array) $r + ['shortfall' => round($r->reorder_level - $r->on_hand, 3)])
            ->all();
    }

    /**
     * Stock aging by last movement: 0-30, 31-60, 61-90, 90+ days. Rows with
     * no movement in 90+ days are also returned as slow-moving.
     */
    public function aging(?int $warehouseId = null): array
    {
        $rows = WarehouseStock::query()
            ->with(['material:id,code,name,unit', 'warehouse:id,code,name'])
            ->when($warehouseId, fn ($q) => $q->where('warehouse_id', $warehouseId))
            ->where('quantity', '>', 0)
            ->get();

        $buckets = ['0_30' => 0.0, '31_60' => 0.0, '61_90' => 0.0, '90_plus' => 0.0];
        $slow = [];
        foreach ($rows as $r) {
            $days = $r->last_movement_at ? (int) $r->last_movement_at->diffInDays(now()) : 999;
            $value = $r->quantity * $r->avg_unit_cost;
            $key = $days <= 30 ? '0_30' : ($days <= 60 ? '31_60' : ($days <= 90 ? '61_90' : '90_plus'));
            $buckets[$key] += $value;
            if ($days > 90) {
                $slow[] = [
                    'warehouse' => $r->warehouse?->code,
                    'material' => $r->material?->name,
                    'unit' => $r->material?->unit,
                    'quantity' => $r->quantity,
                    'value' => round($value, 2),
                    'days_since_movement' => $days,
                ];
            }
        }

        return [
            'value_by_age' => array_map(fn ($v) => round($v, 2), $buckets),
            'slow_moving' => $slow,
        ];
    }
}
