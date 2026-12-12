<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\DTOs;

use Carbon\Carbon;

final readonly class EquipmentRateDTO
{
    public function __construct(
        public int $equipmentId,
        public float $rate,
        public string $effectiveFrom,
    ) {}

    public static function fromArray(
        array $data,
        int $equipmentId
    ): self {
        return new self(
            equipmentId: $equipmentId,
            rate: (float) $data['rate'],
            effectiveFrom: $data['effective_from'],
        );
    }

    public function toArray(): array
    {
        return [
            'equipment_id' => $this->equipmentId,
            'rate' => $this->rate,
            'effective_from' => $this->effectiveFrom,
        ];
    }
}
