<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\DTOs;

final readonly class LabourTypeDTO
{
    public function __construct(
        public string $code,
        public string $name,
        public ?string $category,
        public string $unit,
        public ?string $description,
        public string $status,
    ) {}

    public static function fromArray(
        array $data
    ): self {
        return new self(
            code: $data['code'],
            name: $data['name'],
            category: $data['category'] ?? null,
            unit: $data['unit'],
            description: $data['description'] ?? null,
            status: $data['status'] ?? 'active',
        );
    }

    public function toArray(): array
    {
        return [
            'code' => $this->code,
            'name' => $this->name,
            'category' => $this->category,
            'unit' => $this->unit,
            'description' => $this->description,
            'status' => $this->status,
        ];
    }
}
