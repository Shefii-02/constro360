<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\DTOs;

final readonly class LabourRateDTO
{
    public function __construct(
        public int $labour_type_id,
        public float $rate,
        public string $effective_from,
        public ?string $effective_to,
        public string $source,
        public ?string $notes,
        public string $status,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            labour_type_id: (int) $data['labour_type_id'],
            rate: (float) $data['rate'],
            effective_from: $data['effective_from'],
            effective_to: $data['effective_to'] ?? null,
            source: $data['source'],
            notes: $data['notes'] ?? null,
            status: $data['status'] ?? 'active',
        );
    }

    public function toArray(): array
    {
        return [
            'labour_type_id' => $this->labour_type_id,
            'rate' => $this->rate,
            'effective_from' => $this->effective_from,
            'effective_to' => $this->effective_to,
            'source' => $this->source,
            'notes' => $this->notes,
            'status' => $this->status,
        ];
    }
}
