<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\DTOs;

final readonly class GrnDTO
{
    /** @param GrnItemDTO[] $items */
    public function __construct(
        public int $poId,
        public array $items,
        public ?string $receivedDate = null,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            poId: (int) $data['po_id'],
            receivedDate: $data['received_date'] ?? null,
            items: array_map(fn (array $item) => GrnItemDTO::fromArray($item), $data['items'] ?? []),
        );
    }
}
