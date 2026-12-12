<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Repositories\Contracts;

use App\Modules\Company\Equipment\Models\EquipmentRate;
use Illuminate\Database\Eloquent\Collection;

interface EquipmentRateRepositoryInterface
{
    public function list(
        int $equipmentId
    ): Collection;

    public function create(
        array $data
    ): EquipmentRate;

    public function supersedeActive(
        int $equipmentId
    ): void;
}
