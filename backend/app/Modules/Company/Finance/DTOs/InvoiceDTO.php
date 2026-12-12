<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\DTOs;

final readonly class InvoiceDTO
{
    public function __construct(
        public int $projectId,
        public int $clientId,
        public float $amount,
        public ?string $dueDate,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: (int) $data['project_id'],
            clientId: (int) $data['client_id'],
            amount: (float) $data['amount'],
            dueDate: $data['due_date'] ?? null,
        );
    }
}
