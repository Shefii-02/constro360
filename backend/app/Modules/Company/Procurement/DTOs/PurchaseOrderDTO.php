<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\DTOs;

final readonly class PurchaseOrderDTO
{
    /** @param PoItemDTO[] $items */
    public function __construct(
        public int $requisitionId,
        public int $vendorId,
        public array $items,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            requisitionId: (int) $data['requisition_id'],
            vendorId: (int) $data['vendor_id'],
            items: array_map(fn (array $item) => PoItemDTO::fromArray($item), $data['items'] ?? []),
        );
    }

    public function totalAmount(): float
    {
        return round(array_sum(array_map(fn (PoItemDTO $i) => $i->amount(), $this->items)), 2);
    }
}
