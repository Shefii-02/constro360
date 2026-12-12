<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\DTOs;

final readonly class ApprovalActionDTO
{
    public function __construct(
        public string $action, // approved | rejected | escalated
        public ?string $remarks,
        public string $channel = 'app', // app | mobile | email
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            action: $data['action'],
            remarks: $data['remarks'] ?? null,
            channel: $data['channel'] ?? 'app',
        );
    }
}
