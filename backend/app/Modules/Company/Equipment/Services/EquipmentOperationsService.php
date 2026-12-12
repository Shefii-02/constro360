<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Services;

use App\Models\User;
use App\Modules\Company\Equipment\Models\EquipmentAsset;
use App\Modules\Company\Equipment\Models\EquipmentFuelLog;
use App\Modules\Company\Equipment\Models\EquipmentOperator;
use App\Modules\Company\Equipment\Models\EquipmentUsageLog;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Day-to-day operations: operator assignment, usage (hour/km meter) logs
 * and fuel fills. Logs keep the asset's current meter reading moving
 * forward and refuse readings that go backwards.
 */
final class EquipmentOperationsService
{
    public function assignOperator(EquipmentAsset $asset, array $data): EquipmentOperator
    {
        return DB::transaction(function () use ($asset, $data) {
            // One active operator per machine: close the previous one the day before.
            EquipmentOperator::query()->where('equipment_id', $asset->id)->whereNull('to_date')
                ->update(['to_date' => \Carbon\Carbon::parse($data['from_date'])->subDay()->toDateString()]);

            return EquipmentOperator::query()->create($data + ['equipment_id' => $asset->id]);
        });
    }

    public function logUsage(EquipmentAsset $asset, array $data, User $actor): EquipmentUsageLog
    {
        if ($asset->status === 'retired') {
            throw ValidationException::withMessages(['equipment_id' => 'This equipment is retired.']);
        }

        return DB::transaction(function () use ($asset, $data, $actor) {
            $asset = EquipmentAsset::query()->lockForUpdate()->findOrFail($asset->id);
            $start = (float) ($data['start_meter'] ?? $asset->current_meter);
            $end = (float) $data['end_meter'];
            if ($start + 1e-9 < $asset->current_meter) {
                throw ValidationException::withMessages([
                    'start_meter' => "Start reading {$start} is below the machine's last reading {$asset->current_meter}.",
                ]);
            }
            if ($end <= $start) {
                throw ValidationException::withMessages(['end_meter' => 'End reading must be greater than the start reading.']);
            }
            $worked = $end - $start;
            if ($asset->meter_unit === 'hours' && $worked > 24) {
                throw ValidationException::withMessages(['end_meter' => "{$worked} hours in one day is not possible."]);
            }
            if ((float) ($data['idle_hours'] ?? 0) > 24 - ($asset->meter_unit === 'hours' ? $worked : 0)) {
                throw ValidationException::withMessages(['idle_hours' => 'Worked plus idle hours cannot exceed 24.']);
            }

            $projectId = $data['project_id'] ?? $asset->currentAssignment()?->project_id;
            $log = EquipmentUsageLog::query()->create([
                ...$data,
                'equipment_id' => $asset->id,
                'project_id' => $projectId,
                'start_meter' => $start,
                'logged_by' => $actor->id,
            ]);
            $asset->update(['current_meter' => $end]);

            return $log;
        });
    }

    public function logFuel(EquipmentAsset $asset, array $data, User $actor): EquipmentFuelLog
    {
        if ($asset->fuel_type === 'none') {
            throw ValidationException::withMessages(['equipment_id' => 'This equipment does not use fuel.']);
        }

        return DB::transaction(function () use ($asset, $data, $actor) {
            $asset = EquipmentAsset::query()->lockForUpdate()->findOrFail($asset->id);
            if (isset($data['meter_reading']) && (float) $data['meter_reading'] + 1e-9 < $asset->current_meter) {
                throw ValidationException::withMessages([
                    'meter_reading' => "Reading is below the machine's last reading {$asset->current_meter}.",
                ]);
            }

            $log = EquipmentFuelLog::query()->create([
                ...$data,
                'equipment_id' => $asset->id,
                'project_id' => $data['project_id'] ?? $asset->currentAssignment()?->project_id,
                'amount' => round((float) $data['quantity'] * (float) $data['rate'], 2),
                'filled_by' => $actor->id,
            ]);
            if (isset($data['meter_reading'])) {
                $asset->update(['current_meter' => max($asset->current_meter, (float) $data['meter_reading'])]);
            }

            return $log;
        });
    }
}
