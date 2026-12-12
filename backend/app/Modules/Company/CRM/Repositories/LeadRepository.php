<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Repositories;

use App\Modules\Company\CRM\Models\Lead;
use App\Modules\Company\CRM\Repositories\Contracts\LeadRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class LeadRepository implements LeadRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator
    {
        return Lead::query()
            ->with(['source', 'campaign', 'assignedTo', 'assignedEmployee'])
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when($filters['status_in'] ?? null, fn ($q, $statuses) => $q->whereIn('status', explode(',', (string) $statuses)))
            ->when(($filters['assignment'] ?? null) === 'assigned', fn ($q) => $q->where(fn ($w) => $w->whereNotNull('assigned_to')->orWhereNotNull('assigned_employee_id')))
            ->when(($filters['assignment'] ?? null) === 'unassigned', fn ($q) => $q->whereNull('assigned_to')->whereNull('assigned_employee_id'))
            ->when($filters['assigned_to'] ?? null, fn ($q, $userId) => $q->where('assigned_to', $userId))
            ->when($filters['source_id'] ?? null, fn ($q, $sourceId) => $q->where('source_id', $sourceId))
            ->when($filters['campaign_id'] ?? null, fn ($q, $campaignId) => $q->where('campaign_id', $campaignId))
            ->when($filters['search'] ?? null, fn ($q, $search) => $q->where(function ($q2) use ($search) {
                $q2->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('lead_code', 'like', "%{$search}%");
            }))
            ->latest('id')
            ->paginate($perPage);
    }

    public function find(int $id): ?Lead
    {
        return Lead::query()->with(['source', 'campaign', 'assignedTo', 'assignedEmployee', 'activities'])->find($id);
    }

    public function findOrFail(int $id): Lead
    {
        return Lead::query()->with(['source', 'campaign', 'assignedTo', 'assignedEmployee', 'activities'])->findOrFail($id);
    }

    public function create(array $data): Lead
    {
        return Lead::query()->create($data);
    }

    public function update(Lead $lead, array $data): Lead
    {
        $lead->update($data);

        return $lead->fresh(['source', 'campaign', 'assignedTo', 'assignedEmployee']);
    }

    public function delete(Lead $lead): bool
    {
        return (bool) $lead->delete();
    }

    public function nextLeadCode(): string
    {
        $year = date('Y');
        $count = Lead::query()->where('lead_code', 'like', "LD-{$year}-%")->count() + 1;

        return sprintf('LD-%s-%04d', $year, $count);
    }
}
