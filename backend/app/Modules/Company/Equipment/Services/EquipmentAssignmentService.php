<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Services;

use App\Modules\Company\Equipment\Models\EquipmentAsset;
use App\Modules\Company\Equipment\Models\EquipmentAssignment;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * An asset can only be assigned to one project at a time — assign() closes
 * out any open assignment (assigned_to_date IS NULL) before opening the
 * new one, in a single transaction, and flips the asset's own status
 * alongside it so `status='in_use'` and "has an open assignment" can
 * never drift apart.
 */
final class EquipmentAssignmentService
{
    public function assign(EquipmentAsset $asset, int $projectId, string $assignedFrom): EquipmentAssignment
    {
        if ($asset->status === 'maintenance' || $asset->status === 'retired') {
            throw ValidationException::withMessages(['status' => "This asset is currently '{$asset->status}' and cannot be assigned."]);
        }

        return DB::transaction(function () use ($asset, $projectId, $assignedFrom) {
            $open = $asset->currentAssignment();
            if ($open) {
                $open->update(['assigned_to_date' => $assignedFrom]);
            }

            $assignment = $asset->assignments()->create([
                'project_id' => $projectId,
                'assigned_from' => $assignedFrom,
            ]);

            $asset->update(['status' => 'in_use']);

            return $assignment;
        });
    }

    public function release(EquipmentAssignment $assignment, string $releaseDate): EquipmentAssignment
    {
        $assignment->update(['assigned_to_date' => $releaseDate]);
        $assignment->equipment->update(['status' => 'available']);

        return $assignment->fresh();
    }
}
