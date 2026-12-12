<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Repositories;

use App\Modules\Company\Labour\Models\LabourRate;
use App\Modules\Company\Labour\Repositories\Contracts\LabourRateRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class LabourRateRepository implements LabourRateRepositoryInterface
{
    public function paginate(
        array $filters,
        int $perPage = 20
    ): LengthAwarePaginator {
        return LabourRate::query()
            ->with('labourType')
            ->when(
                $filters['labour_type_id'] ?? null,
                fn ($query, $labourTypeId) =>
                    $query->where('labour_type_id', $labourTypeId)
            )
            ->when(
                $filters['status'] ?? null,
                fn ($query, $status) =>
                    $query->where('status', $status)
            )
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    public function findOrFail(int $id): LabourRate
    {
        return LabourRate::query()
            ->with('labourType')
            ->findOrFail($id);
    }

    public function create(array $data): LabourRate
    {
        return LabourRate::query()
            ->create($data)
            ->load('labourType');
    }

    public function update(
        int $id,
        array $data
    ): LabourRate {
        $rate = LabourRate::query()->findOrFail($id);

        $rate->update($data);

        return $rate->load('labourType');
    }

    public function delete(int $id): bool
    {
        return (bool) LabourRate::query()
            ->whereKey($id)
            ->delete();
    }
}
