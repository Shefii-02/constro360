<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\Services;

use App\Modules\Company\Proposal\DTOs\ProposalApprovalDTO;
use App\Modules\Company\Proposal\Models\Proposal;
use App\Modules\Company\Proposal\Models\ProposalApproval;
use App\Modules\Company\Shared\Services\FeatureAccessService;
use Illuminate\Validation\ValidationException;

final class ProposalApprovalService
{
    public function __construct(private readonly FeatureAccessService $access) {}

    public function record(Proposal $proposal, ProposalApprovalDTO $dto): ProposalApproval
    {
        if (! $this->access->isFeatureEnabled('PROPOSAL.CLIENT_APPROVAL')) {
            throw ValidationException::withMessages(['feature' => 'Client Approval workflow is not enabled for this account.']);
        }

        if ($proposal->status !== 'sent') {
            throw ValidationException::withMessages(['status' => 'Only a sent proposal can be approved or rejected.']);
        }

        $approval = $proposal->approvals()->create([
            'approver_id' => $dto->approverId,
            'approver_type' => $dto->approverType,
            'status' => $dto->status,
            'approved_at' => now(),
            'signature_url' => $dto->signatureUrl,
            'ip_address' => $dto->ipAddress,
        ]);

        $proposal->update(['status' => $dto->status]); // 'approved' or 'rejected'

        return $approval;
    }
}
