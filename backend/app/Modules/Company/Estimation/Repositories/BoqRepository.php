<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Repositories;

use App\Modules\Company\Estimation\Models\Boq;
use App\Modules\Company\Estimation\Repositories\Contracts\BoqRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class BoqRepository implements BoqRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator
    {
        return Boq::query()
            ->with(['items', 'creator', 'project.client:id,name', 'lead:id,name,lead_code'])
            ->when($filters['search'] ?? null, fn ($q, $s) => $q->where(fn ($w) => $w->where('boq_code', 'like', "%{$s}%")->orWhere('title', 'like', "%{$s}%")))
            ->when($filters['project_id'] ?? null, fn ($q, $id) => $q->where('project_id', $id))
            ->when($filters['lead_id'] ?? null, fn ($q, $id) => $q->where('lead_id', $id))
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->latest('id')
            ->paginate($perPage);
    }

    public function findOrFail(int $id): Boq
    {
        return Boq::query()->with(['items.rateAnalysis', 'items.vendorComparisons', 'creator', 'project.client:id,name', 'lead:id,name,lead_code'])->findOrFail($id);
    }

    public function create(array $data): Boq
    {
        return Boq::query()->create($data);
    }

    public function update(Boq $boq, array $data): Boq
    {
        $boq->update($data);

        return $boq->fresh(['items', 'creator', 'project.client:id,name', 'lead:id,name,lead_code']);
    }

    public function nextBoqCode(): string
    {
        $year = date('Y');
        $count = Boq::query()->where('boq_code', 'like', "BOQ-{$year}-%")->count() + 1;

        return sprintf('BOQ-%s-%04d', $year, $count);
    }

    public function latestVersionFor(string $boqCode): int
    {
        return (int) Boq::query()->where('boq_code', $boqCode)->max('version');
    }
}
