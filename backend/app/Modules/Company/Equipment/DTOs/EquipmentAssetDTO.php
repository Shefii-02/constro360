<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\DTOs;

final readonly class EquipmentAssetDTO
{
    public function __construct(
        public string $name,
        public ?string $category,
        public string $ownershipType,
        public ?string $unit,
        public ?string $description,
        public ?string $status,

    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            name: $data['name'],
            category: $data['category'] ?? null,
            ownershipType: $data['ownership_type'] ?? 'owned',
            unit: $data['unit'] ?? '',
            description: $data['description'] ?? '',
            status: $data['status'] ?? 'available',
        );
    }

    public function toArray(): array
    {
        return [
            'name' => $this->name,
            'category' => $this->category,
            'ownership_type' => $this->ownershipType,
            'status' => $this->status,
            'unit'  => $this->unit,
            'description' =>$this->description,
        ];
    }
}
