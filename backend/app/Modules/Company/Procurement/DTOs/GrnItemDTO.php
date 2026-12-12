<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\DTOs;

final readonly class GrnItemDTO
{
    public function __construct(
        public int $poItemId,
        public float $receivedQty,
        public float $acceptedQty,
        public float $rejectedQty,
    ) {}

    public static function fromArray(array $data): self
    {
        $received = (float) $data['received_qty'];
        $accepted = (float) ($data['accepted_qty'] ?? $received);
        $rejected = (float) ($data['rejected_qty'] ?? ($received - $accepted));

        return new self(
            poItemId: (int) $data['po_item_id'],
            receivedQty: $received,
            acceptedQty: $accepted,
            rejectedQty: $rejected,
        );
    }
}
