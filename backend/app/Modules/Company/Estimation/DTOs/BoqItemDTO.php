<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\DTOs;

final readonly class BoqItemDTO
{
    public function __construct(
        public ?string $itemCode,
        public string $description,
        public string $category, // material | labour | equipment
        public string $unit,
        public float $quantity,
        public float $rate,
        public ?int $masterId = null,
        public ?string $notes = null,
    ) {}

    /** A line may point at a BOQ item master row; blanks are filled from it. */
    public static function fromArray(array $data): self
    {
        $master = ! empty($data['boq_item_master_id']) ? \App\Models\BoqItemMaster::withTrashed()->find($data['boq_item_master_id']) : null;

        return new self(
            itemCode: ($data['item_code'] ?? null) ?: $master?->code,
            description: ($data['description'] ?? null) ?: ($master?->name ?? ''),
            category: $data['category'],
            unit: ($data['unit'] ?? null) ?: ($master?->unit ?? ''),
            quantity: (float) $data['quantity'],
            rate: (float) $data['rate'],
            masterId: $master?->id,
            notes: $data['notes'] ?? null,
        );
    }

    public function amount(): float
    {
        return round($this->quantity * $this->rate, 2);
    }

    public function toArray(): array
    {
        return [
            'boq_item_master_id' => $this->masterId,
            'item_code' => $this->itemCode,
            'description' => $this->description,
            'category' => $this->category,
            'unit' => $this->unit,
            'quantity' => $this->quantity,
            'rate' => $this->rate,
            'amount' => $this->amount(),
            'notes' => $this->notes,
        ];
    }
}
