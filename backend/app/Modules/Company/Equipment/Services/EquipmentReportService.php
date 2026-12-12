<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Services;

use App\Modules\Company\Equipment\Models\EquipmentAsset;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Utilization and cost per machine for a period.
 *
 * Utilization = worked hours / available hours, where available hours are
 * (calendar days in period, minus breakdown downtime) × the standard
 * shift length. Only hour-metered machines get a utilization %.
 */
final class EquipmentReportService
{
    public const SHIFT_HOURS = 8;

    public function utilization(string $from, string $to, ?int $projectId = null): array
    {
        $fromD = CarbonImmutable::parse($from)->startOfDay();
        $toD = CarbonImmutable::parse($to)->endOfDay();
        $days = (int) $fromD->diffInDays($toD) + 1;

        $usage = DB::table('equipment_usage_logs')->whereBetween('log_date', [$from, $to])
            ->when($projectId, fn ($q) => $q->where('project_id', $projectId))
            ->groupBy('equipment_id')
            ->selectRaw('equipment_id, SUM(end_meter - start_meter) as worked, SUM(idle_hours) as idle, COUNT(*) as days_logged')
            ->get()->keyBy('equipment_id');
        $fuel = DB::table('equipment_fuel_logs')->whereBetween('log_date', [$from, $to])
            ->when($projectId, fn ($q) => $q->where('project_id', $projectId))
            ->groupBy('equipment_id')->selectRaw('equipment_id, SUM(quantity) as qty, SUM(amount) as amount')
            ->get()->keyBy('equipment_id');
        $maint = DB::table('maintenance_records')->where('status', 'completed')
            ->whereBetween('completed_at', [$fromD, $toD])
            ->groupBy('equipment_id')->selectRaw('equipment_id, SUM(labour_cost + parts_cost) as cost, COUNT(*) as jobs')
            ->get()->keyBy('equipment_id');
        $breakdowns = DB::table('maintenance_records')->where('type', 'breakdown')
            ->where('reported_at', '<=', $toD)
            ->where(fn ($q) => $q->whereNull('completed_at')->orWhere('completed_at', '>=', $fromD))
            ->get(['equipment_id', 'reported_at', 'completed_at'])
            ->groupBy('equipment_id');

        return EquipmentAsset::query()->where('status', '!=', 'retired')->orderBy('code')->get()
            ->map(function (EquipmentAsset $e) use ($usage, $fuel, $maint, $breakdowns, $days, $fromD, $toD) {
                $u = $usage[$e->id] ?? null;
                $f = $fuel[$e->id] ?? null;
                $m = $maint[$e->id] ?? null;
                $downtime = collect($breakdowns[$e->id] ?? [])->sum(function ($b) use ($fromD, $toD) {
                    $start = max(CarbonImmutable::parse($b->reported_at), $fromD);
                    $end = min($b->completed_at ? CarbonImmutable::parse($b->completed_at) : CarbonImmutable::now(), $toD);

                    return max(0, $start->diffInMinutes($end) / 60);
                });
                $worked = round((float) ($u->worked ?? 0), 1);
                $availableHours = max(0, $days * self::SHIFT_HOURS - $downtime * self::SHIFT_HOURS / 24);
                $fuelQty = round((float) ($f->qty ?? 0), 2);
                $fuelCost = round((float) ($f->amount ?? 0), 2);
                $maintCost = round((float) ($m->cost ?? 0), 2);

                return [
                    'equipment_id' => $e->id,
                    'code' => $e->code,
                    'name' => $e->name,
                    'status' => $e->status,
                    'meter_unit' => $e->meter_unit,
                    'worked' => $worked,
                    'idle_hours' => round((float) ($u->idle ?? 0), 1),
                    'days_logged' => (int) ($u->days_logged ?? 0),
                    'utilization_percent' => $e->meter_unit === 'hours' && $availableHours > 0 ? round($worked / $availableHours * 100, 1) : null,
                    'breakdown_hours' => round($downtime, 1),
                    'fuel_quantity' => $fuelQty,
                    'fuel_cost' => $fuelCost,
                    'fuel_per_unit' => $worked > 0 ? round($fuelQty / $worked, 2) : null, // L/hr or L/km
                    'maintenance_cost' => $maintCost,
                    'maintenance_jobs' => (int) ($m->jobs ?? 0),
                    'operating_cost' => round($fuelCost + $maintCost, 2),
                    'cost_per_unit' => $worked > 0 ? round(($fuelCost + $maintCost) / $worked, 2) : null,
                ];
            })
            ->all();
    }
}
