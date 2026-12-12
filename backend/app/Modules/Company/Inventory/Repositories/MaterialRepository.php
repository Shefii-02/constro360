<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Repositories;

use App\Modules\Company\Inventory\Models\MaterialMaster;
use App\Modules\Company\Inventory\Repositories\Contracts\MaterialRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class MaterialRepository implements MaterialRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator
    {
        return MaterialMaster::query()

            ->with('category')
            ->when(
                $filters['category_id'] ?? null,
                fn($q, $id) => $q->where('category_id', $id)
            )
            ->when(
                $filters['search'] ?? null,
                fn($q, $search) => $q->where(function ($q2) use ($search) {
                    $q2->where('name', 'like', "%{$search}%")
                        ->orWhere('code', 'like', "%{$search}%");
                })
            )
            ->orderBy('name')
            ->paginate($perPage);
    }

    public function findOrFail(int $id): MaterialMaster
    {
        return MaterialMaster::query()
            ->with('category')
            ->findOrFail($id);
    }

    public function create(array $data): MaterialMaster
    {
        return MaterialMaster::query()->create($data);
    }

    public function update(int $id, array $data): MaterialMaster
    {
        $material = MaterialMaster::query()->findOrFail($id);

        $material->update($data);

        return $material->fresh('category');
    }

    public function delete(int $id): bool
    {
        $material = MaterialMaster::query()->findOrFail($id);

        return (bool) $material->delete();
    }
}
