<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Repositories;

use App\Modules\Company\Equipment\Models\EquipmentAsset;
use App\Modules\Company\Equipment\Repositories\Contracts\EquipmentRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class EquipmentRepository implements EquipmentRepositoryInterface
{
    public function paginate(
        array $filters,
        int $perPage = 20
    ): LengthAwarePaginator {
        return EquipmentAsset::query()
            ->when(
                $filters['status'] ?? null,
                fn ($q, $status) =>
                    $q->where('status', $status)
            )
            ->when(
                $filters['category'] ?? null,
                fn ($q, $category) =>
                    $q->where('category', $category)
            )
            ->orderBy('name')
            ->paginate($perPage);
    }

    public function findOrFail(
        int $id
    ): EquipmentAsset {
        return EquipmentAsset::query()
            ->with('assignments')
            ->findOrFail($id);
    }

    public function create(
        array $data
    ): EquipmentAsset {
        return EquipmentAsset::query()->create($data);
    }

    public function update(
        EquipmentAsset $equipmentAsset,
        array $data
    ): EquipmentAsset {
        $equipmentAsset->update($data);

        return $equipmentAsset->fresh();
    }

    public function getNextCode(): string
    {
        $lastCode = EquipmentAsset::query()
            ->where('code', 'like', 'EQP-%')
            ->orderByRaw(
                "CAST(SUBSTRING(code, 5) AS UNSIGNED) DESC"
            )
            ->value('code');

        if (!$lastCode) {
            return 'EQP-1';
        }

        $number = (int) substr($lastCode, 4);

        return 'EQP-' . ($number + 1);
    }
}
