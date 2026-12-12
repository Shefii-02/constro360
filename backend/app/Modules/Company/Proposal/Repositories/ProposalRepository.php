<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\Repositories;

use App\Modules\Company\Proposal\Models\Proposal;
use App\Modules\Company\Proposal\Repositories\Contracts\ProposalRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class ProposalRepository implements ProposalRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator
    {
        return Proposal::query()
            ->with(['lead', 'boq'])
            ->when($filters['lead_id'] ?? null, fn ($q, $id) => $q->where('lead_id', $id))
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->latest('id')
            ->paginate($perPage);
    }

    public function findOrFail(int $id): Proposal
    {
        return Proposal::query()->with(['lead', 'boq', 'revisions', 'approvals'])->findOrFail($id);
    }

    public function create(array $data): Proposal
    {
        return Proposal::query()->create($data);
    }

    public function update(Proposal $proposal, array $data): Proposal
    {
        $proposal->update($data);

        return $proposal->fresh();
    }

    public function nextProposalCode(): string
    {
        $year = date('Y');
        $count = Proposal::query()->where('proposal_code', 'like', "PROP-{$year}-%")->count() + 1;

        return sprintf('PROP-%s-%04d', $year, $count);
    }

    public function latestVersionFor(string $proposalCode): int
    {
        return (int) Proposal::query()->where('proposal_code', $proposalCode)->max('version');
    }
}
