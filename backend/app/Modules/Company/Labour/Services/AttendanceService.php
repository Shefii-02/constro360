<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Services;

use App\Models\User;
use App\Modules\Company\Labour\DTOs\AttendanceDTO;
use App\Modules\Company\Labour\Models\Attendance;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Bulk-marks attendance for a whole crew in one call — this is the shape
 * a site engineer's mobile "mark today's attendance" screen actually
 * needs (one date, one project, many labourers), not one row at a time.
 */
final class AttendanceService
{
    /**
     * A labourer works one site per day: marking them present (or half day) on a
     * second project for the same date would count them twice in attendance,
     * wages and the dashboard. Absent rows never conflict.
     */
    private function assertNotOnAnotherProject(AttendanceDTO $dto): void
    {
        if ($dto->status === 'absent') {
            return;
        }

        $clashes = Attendance::query()
            ->whereIn('labourer_id', $dto->labourerIds)
            ->whereDate('date', $dto->date)
            ->where('project_id', '!=', $dto->projectId)
            ->whereIn('status', ['present', 'half_day'])
            ->with('labourer:id,name')
            ->get();

        if ($clashes->isNotEmpty()) {
            $names = $clashes->map(fn ($a) => $a->labourer?->name ?? "#{$a->labourer_id}")->unique()->take(5)->implode(', ');

            throw ValidationException::withMessages([
                'labourer_ids' => "Already marked present on another project for {$dto->date}: {$names}. A labourer can only be on one project per day.",
            ]);
        }
    }

    public function markBulk(AttendanceDTO $dto, User $actor): Collection
    {
        return DB::transaction(function () use ($dto, $actor) {
            $this->assertNotOnAnotherProject($dto);

            $rows = collect($dto->labourerIds)->map(fn (int $labourerId) => Attendance::query()->updateOrCreate(
                ['labourer_id' => $labourerId, 'project_id' => $dto->projectId, 'date' => $dto->date],
                ['shift_id' => $dto->shiftId, 'status' => $dto->status, 'marked_by' => $actor->id]
            ));

            return $rows;
        });
    }
}
