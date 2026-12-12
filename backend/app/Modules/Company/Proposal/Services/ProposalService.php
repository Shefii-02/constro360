<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\Services;

use App\Models\User;
use App\Modules\Company\Proposal\DTOs\ProposalDTO;
use App\Modules\Company\Proposal\Models\Proposal;
use App\Modules\Company\Proposal\Repositories\Contracts\ProposalRepositoryInterface;
use App\Modules\Company\Shared\Services\FeatureAccessService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class ProposalService
{
    public function __construct(
        private readonly ProposalRepositoryInterface $proposals,
        private readonly FeatureAccessService $access,
    ) {}

    public function list(array $filters)
    {
        return $this->proposals->paginate($filters);
    }

    public function find(int $id): Proposal
    {
        return $this->proposals->findOrFail($id);
    }

    public function create(ProposalDTO $dto, User $actor): Proposal
    {
        $data = $dto->toArray();
        $data['proposal_code'] = $this->proposals->nextProposalCode();
        $data['version'] = 1;
        $data['status'] = 'draft';
        $data['created_by'] = $actor->id;

        return $this->proposals->create($data);
    }

    /**
     * Same shape as BoqService::createRevision — new row, same code,
     * version + 1. Gated behind REVISION_MANAGEMENT since a company on a
     * lower plan might only be allowed one shot at a proposal.
     */
    public function createRevision(Proposal $original, ProposalDTO $dto, User $actor): Proposal
    {
        if (! $this->access->isFeatureEnabled('PROPOSAL.REVISION_MANAGEMENT')) {
            throw ValidationException::withMessages(['feature' => 'Revision Management is not enabled for this account.']);
        }

        return DB::transaction(function () use ($original, $dto, $actor) {
            $nextVersion = $this->proposals->latestVersionFor($original->proposal_code) + 1;

            $revision = $this->proposals->create([
                ...$dto->toArray(),
                'proposal_code' => $original->proposal_code,
                'version' => $nextVersion,
                'status' => 'draft',
                'created_by' => $actor->id,
            ]);

            \App\Modules\Company\Proposal\Models\ProposalRevision::query()->create([
                'proposal_id' => $original->id,
                'version_no' => $nextVersion,
                'changes_summary' => "Revised from v{$original->version} to v{$nextVersion}",
                'created_at' => now(),
            ]);

            return $revision;
        });
    }

    public function send(Proposal $proposal): Proposal
    {
        if ($proposal->status !== 'draft') {
            throw ValidationException::withMessages(['status' => 'Only a draft proposal can be sent.']);
        }

        return $this->proposals->update($proposal, ['status' => 'sent']);
    }
}
