<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Repositories;

use App\Modules\Company\Vendor\Models\VendorCategory;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class VendorCategoryRepository
{
    public function paginate(
        array $filters = []
    ): LengthAwarePaginator {
        return VendorCategory::query()
            ->when(
                $filters['search'] ?? null,
                function ($query, $search) {
                    $query->where(function ($q) use ($search) {
                        $q->where(
                            'name',
                            'like',
                            "%{$search}%"
                        )
                        ->orWhere(
                            'code',
                            'like',
                            "%{$search}%"
                        );
                    });
                }
            )
            ->when(
                isset($filters['status']),
                fn ($query) =>
                    $query->where(
                        'status',
                        (bool) $filters['status']
                    )
            )
            ->latest('id')
            ->paginate(
                (int) ($filters['per_page'] ?? 20)
            );
    }

    public function find(
        int $id,
        bool $withTrashed = false
    ): ?VendorCategory {
        $query = VendorCategory::query();

        if ($withTrashed) {
            $query->withTrashed();
        }

        return $query->find($id);
    }

    public function create(
        array $data
    ): VendorCategory {
        return VendorCategory::create($data);
    }

    public function update(
        VendorCategory $category,
        array $data
    ): VendorCategory {
        $category->update($data);

        return $category->refresh();
    }

    public function delete(
        VendorCategory $category
    ): bool {
        return (bool) $category->delete();
    }

    public function restore(
        VendorCategory $category
    ): bool {
        return (bool) $category->restore();
    }

    public function nextCode(): string
    {
        $lastId = VendorCategory::withTrashed()
            ->max('id');

        return 'VCAT-' . ((int) $lastId + 1);
    }
}
