<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Services;

use App\Modules\Company\Equipment\DTOs\EquipmentRateDTO;
use App\Modules\Company\Equipment\Models\EquipmentRate;
use App\Modules\Company\Equipment\Repositories\Contracts\EquipmentRateRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

final class EquipmentRateService
{
    public function __construct(
        private readonly EquipmentRateRepositoryInterface $repository
    ) {}

    public function list(
        int $equipmentId
    ): Collection {
        EquipmentRate::refreshStatuses($equipmentId);

        return $this->repository->list(
            $equipmentId
        );
    }

    public function create(
        EquipmentRateDTO $dto
    ): EquipmentRate {
        return DB::transaction(
            function () use ($dto) {
                $rate = $this->repository->create([
                    ...$dto->toArray(),
                    'status' => 'scheduled',
                ]);
                EquipmentRate::refreshStatuses($dto->equipmentId);

                return $rate->fresh();
            }
        );
    }
}
