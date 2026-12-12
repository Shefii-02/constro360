<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\Repositories\Contracts;

use App\Modules\Company\Proposal\Models\Proposal;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ProposalRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function findOrFail(int $id): Proposal;

    public function create(array $data): Proposal;

    public function update(Proposal $proposal, array $data): Proposal;

    public function nextProposalCode(): string;

    public function latestVersionFor(string $proposalCode): int;
}
