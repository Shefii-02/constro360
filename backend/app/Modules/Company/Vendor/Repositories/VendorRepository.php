<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Repositories;

use App\Modules\Company\Vendor\Models\Vendor;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class VendorRepository
{
    public function paginate(
        array $filters = []
    ): LengthAwarePaginator {
        return Vendor::query()
            ->with('category')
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
                        )
                        ->orWhere(
                            'gstin',
                            'like',
                            "%{$search}%"
                        )
                        ->orWhere(
                            'phone',
                            'like',
                            "%{$search}%"
                        );
                    });
                }
            )
            ->when(
                $filters['category_id'] ?? null,
                fn ($query, $categoryId) =>
                    $query->where(
                        'category_id',
                        $categoryId
                    )
            )
            ->when(
                $filters['status'] ?? null,
                fn ($query, $status) =>
                    $query->where(
                        'status',
                        $status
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
    ): ?Vendor {
        $query = Vendor::query();

        if ($withTrashed) {
            $query->withTrashed();
        }

        return $query
            ->with('category')
            ->find($id);
    }

    public function create(
        array $data
    ): Vendor {
        return Vendor::create($data);
    }

    public function update(
        Vendor $vendor,
        array $data
    ): Vendor {
        $vendor->update($data);

        return $vendor->refresh();
    }

    public function delete(
        Vendor $vendor
    ): bool {
        return (bool) $vendor->delete();
    }

    public function restore(
        Vendor $vendor
    ): bool {
        return (bool) $vendor->restore();
    }

    public function nextCode(): string
    {
        $lastId = Vendor::withTrashed()
            ->max('id');

        return 'VEN-' . ((int) $lastId + 1);
    }
}
