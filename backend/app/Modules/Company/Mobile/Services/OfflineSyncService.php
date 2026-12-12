<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Services;

use App\Models\User;
use App\Modules\Company\Mobile\Models\OfflineSyncQueueItem;
use Illuminate\Support\Facades\DB;

/**
 * Handles QUEUEING and marking sync results only. It deliberately does
 * NOT replay queued actions against their real endpoints (e.g. actually
 * calling AttendanceController::store() for a queued attendance action)
 * — that requires a generic action dispatcher mapping action_type strings
 * to real controller/service calls, which is a meaningful piece of
 * infrastructure in its own right and out of scope for this reference
 * build. What's here is the honest, working part: the mobile app can
 * enqueue an action while offline, and the server can list/process/mark
 * items — same pattern as AiAlertService (lifecycle managed, generation
 * logic explicitly not faked) and AuditLogService (write path
 * established, not retrofitted everywhere).
 */
final class OfflineSyncService
{
    public function enqueue(User $user, string $actionType, array $payload): OfflineSyncQueueItem
    {
        return OfflineSyncQueueItem::query()->create([
            'user_id' => $user->id,
            'action_type' => $actionType,
            'payload' => $payload,
            'status' => 'pending',
            'created_at' => now(),
        ]);
    }

    public function pendingFor(User $user): \Illuminate\Database\Eloquent\Collection
    {
        return OfflineSyncQueueItem::query()
            ->where('user_id', $user->id)
            ->where('status', 'pending')
            ->orderBy('created_at')
            ->get();
    }

    /**
     * Marks an item as synced/failed once the CALLER has actually
     * processed it (e.g. a client that replayed the action itself and is
     * reporting the outcome back, or a future dispatcher implementation).
     */
    public function markResult(OfflineSyncQueueItem $item, bool $success): OfflineSyncQueueItem
    {
        return DB::transaction(function () use ($item, $success) {
            $item->update([
                'status' => $success ? 'synced' : 'failed',
                'synced_at' => now(),
            ]);

            return $item->fresh();
        });
    }
}
