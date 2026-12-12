<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\DTOs;

final readonly class BoqDTO
{
    /** @param BoqItemDTO[] $items */
    public function __construct(
        public ?int $projectId,
        public ?int $leadId,
        public array $items,
        public ?string $title = null,
        public ?string $description = null,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: isset($data['project_id']) ? (int) $data['project_id'] : null,
            leadId: isset($data['lead_id']) ? (int) $data['lead_id'] : null,
            title: $data['title'] ?? null,
            description: $data['description'] ?? null,
            items: array_map(
                static fn (array $item) => BoqItemDTO::fromArray($item),
                $data['items'] ?? []
            ),
        );
    }

    public function totalAmount(): float
    {
        return round(array_sum(array_map(fn (BoqItemDTO $i) => $i->amount(), $this->items)), 2);
    }
}
