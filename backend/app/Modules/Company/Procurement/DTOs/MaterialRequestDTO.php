<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\DTOs;

final readonly class MaterialRequestDTO
{
    public function __construct(
        public int $projectId,
        public int $materialId,
        public float $quantity,
        public ?string $requiredByDate,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: (int) $data['project_id'],
            materialId: (int) $data['material_id'],
            quantity: (float) $data['quantity'],
            requiredByDate: $data['required_by_date'] ?? null,
        );
    }

    public function toArray(): array
    {
        return [
            'project_id' => $this->projectId,
            'material_id' => $this->materialId,
            'quantity' => $this->quantity,
            'required_by_date' => $this->requiredByDate,
            'status' => 'pending',
        ];
    }
}
