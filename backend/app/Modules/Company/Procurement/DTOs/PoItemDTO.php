<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\DTOs;

final readonly class PoItemDTO
{
    public function __construct(
        public int $materialId,
        public float $quantity,
        public float $rate,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            materialId: (int) $data['material_id'],
            quantity: (float) $data['quantity'],
            rate: (float) $data['rate'],
        );
    }

    public function amount(): float
    {
        return round($this->quantity * $this->rate, 2);
    }

    public function toArray(): array
    {
        return [
            'material_id' => $this->materialId,
            'quantity' => $this->quantity,
            'rate' => $this->rate,
            'amount' => $this->amount(),
        ];
    }
}
