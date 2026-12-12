<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Repositories\Contracts;

use App\Modules\Company\Equipment\Models\EquipmentAsset;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface EquipmentRepositoryInterface
{
    public function paginate(
        array $filters,
        int $perPage = 20
    ): LengthAwarePaginator;

    public function findOrFail(
        int $id
    ): EquipmentAsset;

    public function create(
        array $data
    ): EquipmentAsset;

    public function update(
        EquipmentAsset $equipmentAsset,
        array $data
    ): EquipmentAsset;

    public function getNextCode(): string;
}
