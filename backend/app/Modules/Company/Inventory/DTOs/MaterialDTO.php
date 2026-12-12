<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\DTOs;

use App\Models\Material;
use App\Modules\Company\Inventory\Models\MaterialCategory;
use App\Modules\Company\Inventory\Models\MaterialMaster;

final readonly class MaterialDTO
{
    public function __construct(
        public string $code,
        public string $name,
        public ?int $categoryId,
        public string $unit,
        public float $reorderLevel,
    ) {}

    public static function fromArray(array $data): self
    {
        // Code is "<CATEGORY>-<n>", or "MAT-<n>" for uncategorised materials.
        // Count soft-deleted rows too so a code is never reissued.
        $categoryId = $data['category_id'] ?? null;
        $prefix = $categoryId ? MaterialCategory::query()->whereKey($categoryId)->value('code') : 'MAT';
        $materialCount = MaterialMaster::withTrashed()
            ->when($categoryId, fn ($q) => $q->where('category_id', $categoryId), fn ($q) => $q->whereNull('category_id'))
            ->count();
        $code = $prefix . '-' . ($materialCount + 1);

        return new self(
            code: $code,
            name: $data['name'],
            categoryId: isset($data['category_id']) ? (int) $data['category_id'] : null,
            unit: $data['unit'],
            reorderLevel: (float) ($data['reorder_level'] ?? 0),
        );
    }

    public function toArray(): array
    {
        return [
            'code' => $this->code,
            'name' => $this->name,
            'category_id' => $this->categoryId,
            'unit' => $this->unit,
            'reorder_level' => $this->reorderLevel,
        ];
    }
}
