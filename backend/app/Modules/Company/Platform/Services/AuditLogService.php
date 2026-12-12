<?php

declare(strict_types=1);

namespace App\Modules\Company\Platform\Services;

use App\Models\User;
use App\Modules\Company\Platform\Models\AuditLog;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

/**
 * The single write path for audit entries. Other modules call
 * AuditLogService::record() from their own Services at the point of
 * mutation (e.g. LeadService::updateStatus() could call this after a
 * status change) — this reference build wires it into a couple of
 * representative call sites rather than every single mutation across
 * all 16 modules, which would be a large mechanical change better done
 * as its own pass. The point here is the service exists and the
 * pattern is established, not that every mutation already calls it.
 */
final class AuditLogService
{
    public function record(
        ?User $actor,
        string $action,
        string $entityType,
        int $entityId,
        ?array $oldValue,
        ?array $newValue,
        ?string $ipAddress = null,
    ): AuditLog {
        return AuditLog::query()->create([
            'user_id' => $actor?->id,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'old_value' => $oldValue,
            'new_value' => $newValue,
            'ip_address' => $ipAddress,
            'created_at' => now(),
        ]);
    }

    public function forEntity(string $entityType, int $entityId, int $perPage = 20): LengthAwarePaginator
    {
        return AuditLog::query()
            ->where('entity_type', $entityType)
            ->where('entity_id', $entityId)
            ->latest('created_at')
            ->paginate($perPage);
    }

    public function forUser(int $userId, int $perPage = 20): LengthAwarePaginator
    {
        return AuditLog::query()
            ->where('user_id', $userId)
            ->latest('created_at')
            ->paginate($perPage);
    }
}
