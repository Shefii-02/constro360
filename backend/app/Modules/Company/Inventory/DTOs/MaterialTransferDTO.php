<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\DTOs;

final readonly class MaterialTransferDTO
{
    public function __construct(
        public int $fromProjectId,
        public int $toProjectId,
        public int $materialId,
        public float $quantity,
        public string $transferDate,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            fromProjectId: (int) $data['from_project_id'],
            toProjectId: (int) $data['to_project_id'],
            materialId: (int) $data['material_id'],
            quantity: (float) $data['quantity'],
            transferDate: $data['transfer_date'],
        );
    }
}
