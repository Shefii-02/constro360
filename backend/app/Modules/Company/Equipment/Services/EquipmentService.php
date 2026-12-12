<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Services;

use App\Modules\Company\Equipment\DTOs\EquipmentAssetDTO;
use App\Modules\Company\Equipment\Models\EquipmentAsset;
use App\Modules\Company\Equipment\Repositories\Contracts\EquipmentRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class EquipmentService
{
    public function __construct(
        private readonly EquipmentRepositoryInterface $repository
    ) {}

    public function list(
        array $filters
    ): LengthAwarePaginator {
        return $this->repository->paginate($filters);
    }

    public function find(
        int $id
    ): EquipmentAsset {
        return $this->repository->findOrFail($id);
    }

    public function register(
        EquipmentAssetDTO $dto
    ): EquipmentAsset {
        return DB::transaction(function () use ($dto) {
            $data = $dto->toArray();

            $data['code'] =
                $this->repository->getNextCode();

            return $this->repository->create($data);
        });
    }

    public function update(
        int $id,
        EquipmentAssetDTO $dto
    ): EquipmentAsset {
        $equipment = $this->repository
            ->findOrFail($id);

        return $this->repository->update(
            $equipment,
            $dto->toArray()
        );
    }

    public function setMaintenance(
        EquipmentAsset $equipmentAsset,
        Request $request
    ): EquipmentAsset {
        $equipmentAsset->update([
            'status' => $request->status,
        ]);

        return $equipmentAsset->fresh();
    }
}
