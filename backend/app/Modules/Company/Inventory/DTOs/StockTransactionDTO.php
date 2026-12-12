<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\DTOs;

final readonly class StockTransactionDTO
{
    public function __construct(
        public int $projectId,
        public int $materialId,
        public string $type, // receipt | consumption | transfer
        public float $quantity,
        public ?string $referenceType = null,
        public ?int $referenceId = null,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: (int) $data['project_id'],
            materialId: (int) $data['material_id'],
            type: $data['type'],
            quantity: (float) $data['quantity'],
            referenceType: $data['reference_type'] ?? null,
            referenceId: isset($data['reference_id']) ? (int) $data['reference_id'] : null,
        );
    }
}
