<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Repositories;

use App\Modules\Company\Quality\Models\Inspection;
use App\Modules\Company\Quality\Repositories\Contracts\InspectionRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class InspectionRepository implements InspectionRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator
    {
        return Inspection::query()
            ->when($filters['project_id'] ?? null, fn ($q, $id) => $q->where('project_id', $id))
            ->when($filters['type'] ?? null, fn ($q, $type) => $q->where('type', $type))
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->latest('id')
            ->paginate($perPage);
    }

    public function findOrFail(int $id): Inspection
    {
        return Inspection::query()->with(['checklistItems', 'ncrs', 'inspector'])->findOrFail($id);
    }

    public function create(array $data): Inspection
    {
        return Inspection::query()->create($data);
    }
}
