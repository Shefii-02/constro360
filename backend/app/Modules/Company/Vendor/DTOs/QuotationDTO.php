<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\DTOs;

final readonly class QuotationDTO
{
    public function __construct(
        public int $vendorId,
        public float $totalAmount,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            vendorId: (int) $data['vendor_id'],
            totalAmount: (float) $data['total_amount'],
        );
    }
}
