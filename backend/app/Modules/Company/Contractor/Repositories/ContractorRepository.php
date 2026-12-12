<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Repositories;

use App\Modules\Company\Contractor\Models\Contractor;
use App\Modules\Company\Contractor\Repositories\Contracts\ContractorRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class ContractorRepository implements ContractorRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator
    {
        return Contractor::query()
            ->when($filters['trade_type'] ?? null, fn ($q, $trade) => $q->where('trade_type', $trade))
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when($filters['search'] ?? null, fn ($q, $search) => $q->where('name', 'like', "%{$search}%"))
            ->orderBy('name')
            ->paginate($perPage);
    }

    public function findOrFail(int $id): Contractor
    {
        return Contractor::query()->with(['workOrders', 'evaluations'])->findOrFail($id);
    }

    public function create(array $data): Contractor
    {
        return Contractor::query()->create($data);
    }
}
