<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\DTOs;

final readonly class ApprovalLevelDTO
{
    public function __construct(
        public int $sequence,
        public int $approverRoleId,
        public int $escalationHours,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            sequence: (int) $data['sequence'],
            approverRoleId: (int) $data['approver_role_id'],
            escalationHours: (int) ($data['escalation_hours'] ?? 24),
        );
    }
}
