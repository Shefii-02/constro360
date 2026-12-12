<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Services;

use App\Models\User;
use App\Modules\Company\Equipment\Models\EquipmentAsset;
use App\Modules\Company\Equipment\Models\MaintenanceRecord;
use App\Modules\Company\Equipment\Models\MaintenanceSchedule;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Preventive schedules and maintenance jobs.
 *
 * A breakdown or started job takes the machine out of service
 * (status 'maintenance'); completing the last open job puts it back to
 * 'in_use' if it still has a project assignment, else 'available'.
 * Completing a preventive job rolls its schedule forward.
 */
final class MaintenanceService
{
    public function createSchedule(EquipmentAsset $asset, array $data): MaintenanceSchedule
    {
        $schedule = new MaintenanceSchedule($data + ['equipment_id' => $asset->id]);
        // First due point counts from today / the current meter unless a last-done point is given.
        $schedule->rollForward(
            $data['last_done_date'] ?? now()->toDateString(),
            isset($data['last_done_meter']) ? (float) $data['last_done_meter'] : $asset->current_meter,
        );

        return $schedule;
    }

    /** Active schedules due within $days days or $meterWindow hours/km. */
    public function due(int $days = 7, float $meterWindow = 50): Collection
    {
        return MaintenanceSchedule::query()
            ->with('equipment:id,code,name,current_meter,meter_unit,status')
            ->where('is_active', true)
            ->get()
            ->map(function (MaintenanceSchedule $s) use ($days, $meterWindow) {
                $current = $s->equipment?->current_meter ?? 0;
                if ($s->interval_type === 'days') {
                    $daysLeft = (int) now()->startOfDay()->diffInDays($s->next_due_date, false);
                    $isDue = $daysLeft <= $days;
                    $remaining = $daysLeft;
                } else {
                    $remaining = round(($s->next_due_meter ?? 0) - $current, 1);
                    $isDue = $remaining <= $meterWindow;
                }
                $hasOpenJob = MaintenanceRecord::query()->where('maintenance_schedule_id', $s->id)->where('status', '!=', 'completed')->exists();

                return $isDue ? $s->toArray() + [
                    'remaining' => $remaining,
                    'overdue' => $remaining < 0,
                    'has_open_job' => $hasOpenJob,
                ] : null;
            })
            ->filter()
            ->sortBy('remaining')
            ->values();
    }

    public function raise(EquipmentAsset $asset, array $data, User $actor): MaintenanceRecord
    {
        if (($data['maintenance_schedule_id'] ?? null)
            && ! MaintenanceSchedule::query()->whereKey($data['maintenance_schedule_id'])->where('equipment_id', $asset->id)->exists()) {
            throw ValidationException::withMessages(['maintenance_schedule_id' => 'Schedule does not belong to this equipment.']);
        }

        return DB::transaction(function () use ($asset, $data, $actor) {
            $seq = MaintenanceRecord::query()->whereYear('created_at', now()->year)->lockForUpdate()->count() + 1;
            $record = MaintenanceRecord::query()->create($data + [
                'job_no' => sprintf('MJ-%d-%04d', now()->year, $seq),
                'equipment_id' => $asset->id,
                'status' => 'open',
                'reported_at' => $data['reported_at'] ?? now(),
                'meter_reading' => $data['meter_reading'] ?? $asset->current_meter,
                'reported_by' => $actor->id,
            ]);
            if ($record->type === 'breakdown') {
                $asset->update(['status' => 'maintenance']);
            }

            return $record;
        });
    }

    public function start(MaintenanceRecord $record): MaintenanceRecord
    {
        if ($record->status !== 'open') {
            throw ValidationException::withMessages(['status' => 'Only an open job can be started.']);
        }
        DB::transaction(function () use ($record) {
            $record->update(['status' => 'in_progress', 'started_at' => now()]);
            $record->equipment->update(['status' => 'maintenance']);
        });

        return $record->fresh();
    }

    public function complete(MaintenanceRecord $record, array $data): MaintenanceRecord
    {
        if ($record->status === 'completed') {
            throw ValidationException::withMessages(['status' => 'This job is already completed.']);
        }

        return DB::transaction(function () use ($record, $data) {
            $completedAt = $data['completed_at'] ?? now();
            $record->update([
                'status' => 'completed',
                'started_at' => $record->started_at ?? $record->reported_at,
                'completed_at' => $completedAt,
                'work_done' => $data['work_done'],
                'labour_cost' => $data['labour_cost'] ?? 0,
                'parts_cost' => $data['parts_cost'] ?? 0,
                'vendor' => $data['vendor'] ?? $record->vendor,
            ]);

            if ($record->schedule) {
                $record->schedule->rollForward(
                    \Carbon\Carbon::parse($completedAt)->toDateString(),
                    $record->meter_reading ?? $record->equipment->current_meter,
                );
            }

            $asset = $record->equipment;
            $stillOpen = MaintenanceRecord::query()->where('equipment_id', $asset->id)
                ->whereKeyNot($record->id)->where('status', 'in_progress')->exists()
                || MaintenanceRecord::query()->where('equipment_id', $asset->id)
                    ->whereKeyNot($record->id)->where('type', 'breakdown')->where('status', '!=', 'completed')->exists();
            if (! $stillOpen && $asset->status === 'maintenance') {
                $asset->update(['status' => $asset->currentAssignment() ? 'in_use' : 'available']);
            }

            return $record->fresh(['equipment', 'schedule']);
        });
    }
}
