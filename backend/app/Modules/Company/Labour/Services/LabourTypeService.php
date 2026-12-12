<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Services;

use App\Modules\Company\Labour\DTOs\LabourTypeDTO;
use App\Modules\Company\Labour\Models\LabourType;
use App\Modules\Company\Labour\Repositories\Contracts\LabourTypeRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class LabourTypeService
{
    public function __construct(
        private readonly LabourTypeRepositoryInterface $repository
    ) {}

    public function list(
        array $filters
    ): LengthAwarePaginator {
        return $this->repository->paginate(
            $filters
        );
    }

    public function find(
        int $id
    ): LabourType {
        return $this->repository->findOrFail(
            $id
        );
    }

    public function create(
        LabourTypeDTO $dto
    ): LabourType {
        return $this->repository->create(
            $dto->toArray()
        );
    }

    public function update(
        int $id,
        LabourTypeDTO $dto
    ): LabourType {
        return $this->repository->update(
            $id,
            $dto->toArray()
        );
    }

    public function delete(
        int $id
    ): bool {
        return $this->repository->delete($id);
    }

    public function restore(
        int $id
    ): LabourType {
        return $this->repository->restore($id);
    }
}
