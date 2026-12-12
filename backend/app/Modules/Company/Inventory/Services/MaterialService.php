<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Services;

use App\Modules\Company\Inventory\DTOs\MaterialDTO;
use App\Modules\Company\Inventory\Models\MaterialMaster;
use App\Modules\Company\Inventory\Repositories\Contracts\MaterialRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class MaterialService
{
    public function __construct(
        private readonly MaterialRepositoryInterface $materials
    ) {}

    public function list(array $filters): LengthAwarePaginator
    {
        return $this->materials->paginate($filters);
    }

    public function find(int $id): MaterialMaster
    {
        return $this->materials->findOrFail($id);
    }

    public function create(MaterialDTO $dto): MaterialMaster
    {
        return $this->materials->create($dto->toArray());
    }

    public function update(int $id, array $data): MaterialMaster
    {
        return $this->materials->update($id, $data);
    }
    public function delete(int $id): bool
    {
        return $this->materials->delete($id);
    }
}
