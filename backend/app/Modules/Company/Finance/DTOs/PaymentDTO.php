<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\DTOs;

final readonly class PaymentDTO
{
    public function __construct(
        public float $amount,
        public string $receivedDate,
        public string $mode,
        public ?string $referenceNo,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            amount: (float) $data['amount'],
            receivedDate: $data['received_date'],
            mode: $data['mode'],
            referenceNo: $data['reference_no'] ?? null,
        );
    }
}
