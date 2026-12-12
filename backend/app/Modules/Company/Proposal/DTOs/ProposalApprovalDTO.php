<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\DTOs;

final readonly class ProposalApprovalDTO
{
    public function __construct(
        public string $approverType, // internal_user | client_contact
        public ?int $approverId,
        public string $status, // approved | rejected
        public ?string $signatureUrl,
        public ?string $ipAddress,
    ) {}

    public static function fromArray(array $data, ?string $ip): self
    {
        return new self(
            approverType: $data['approver_type'] ?? 'client_contact',
            approverId: isset($data['approver_id']) ? (int) $data['approver_id'] : null,
            status: $data['status'],
            signatureUrl: $data['signature_url'] ?? null,
            ipAddress: $ip,
        );
    }
}
