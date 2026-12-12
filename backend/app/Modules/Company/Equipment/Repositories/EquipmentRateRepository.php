<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Repositories;

use App\Modules\Company\Equipment\Models\EquipmentRate;
use App\Modules\Company\Equipment\Repositories\Contracts\EquipmentRateRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;

final class EquipmentRateRepository implements EquipmentRateRepositoryInterface
{
    public function list(
        int $equipmentId
    ): Collection {
        return EquipmentRate::query()
            ->where(
                'equipment_id',
                $equipmentId
            )
            ->orderByDesc('effective_from')
            ->get();
    }

    public function create(
        array $data
    ): EquipmentRate {
        return EquipmentRate::query()
            ->create($data);
    }

    public function supersedeActive(
        int $equipmentId
    ): void {
        EquipmentRate::query()
            ->where(
                'equipment_id',
                $equipmentId
            )
            ->where(
                'status',
                'active'
            )
            ->update([
                'status' => 'superseded',
            ]);
    }
}
