<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\DTOs;

final readonly class RunningBillDTO
{
    public function __construct(
        public int $workOrderId,
        public ?string $period,
        public float $amountClaimed,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            workOrderId: (int) $data['work_order_id'],
            period: $data['period'] ?? null,
            amountClaimed: (float) $data['amount_claimed'],
        );
    }
}
