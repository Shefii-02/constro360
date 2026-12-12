<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Repositories;

use App\Modules\Company\Labour\Models\LabourType;
use App\Modules\Company\Labour\Repositories\Contracts\LabourTypeRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class LabourTypeRepository
    implements LabourTypeRepositoryInterface
{
    public function paginate(
        array $filters,
        int $perPage = 20
    ): LengthAwarePaginator {

        return LabourType::query()
            ->withTrashed()

            ->when(
                $filters['category'] ?? null,
                fn ($q, $category) =>
                    $q->where(
                        'category',
                        $category
                    )
            )

            ->when(
                $filters['status'] ?? null,
                fn ($q, $status) =>
                    $q->where(
                        'status',
                        $status
                    )
            )

            ->when(
                $filters['search'] ?? null,
                function ($q, $search) {
                    $q->where(function ($q2) use ($search) {
                        $q2
                            ->where(
                                'code',
                                'like',
                                "%{$search}%"
                            )
                            ->orWhere(
                                'name',
                                'like',
                                "%{$search}%"
                            )
                            ->orWhere(
                                'category',
                                'like',
                                "%{$search}%"
                            );
                    });
                }
            )

            ->orderBy('name')
            ->paginate($perPage);
    }

    public function findOrFail(
        int $id
    ): LabourType {
        return LabourType::query()
            ->withTrashed()
            ->findOrFail($id);
    }

    public function create(
        array $data
    ): LabourType {
        return LabourType::query()
            ->create($data);
    }

    public function update(
        int $id,
        array $data
    ): LabourType {

        $labourType =
            LabourType::query()
                ->findOrFail($id);

        $labourType->update($data);

        return $labourType->refresh();
    }

    public function delete(
        int $id
    ): bool {

        $labourType =
            LabourType::query()
                ->findOrFail($id);

        return (bool) $labourType->delete();
    }

    public function restore(
        int $id
    ): LabourType {

        $labourType =
            LabourType::withTrashed()
                ->findOrFail($id);

        $labourType->restore();

        return $labourType->refresh();
    }
}
