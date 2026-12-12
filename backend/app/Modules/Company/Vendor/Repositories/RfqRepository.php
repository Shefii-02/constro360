<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Repositories;

use App\Modules\Company\Vendor\Models\Rfq;
use App\Modules\Company\Vendor\Repositories\Contracts\RfqRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class RfqRepository implements RfqRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator
    {
        return Rfq::query()
            ->when($filters['project_id'] ?? null, fn ($q, $id) => $q->where('project_id', $id))
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->latest('id')
            ->paginate($perPage);
    }

    public function findOrFail(int $id): Rfq
    {
        return Rfq::query()->with(['vendors', 'quotations.vendor'])->findOrFail($id);
    }

    public function create(array $data): Rfq
    {
        return Rfq::query()->create($data);
    }
}
