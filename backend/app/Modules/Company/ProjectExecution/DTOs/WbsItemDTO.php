<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\DTOs;

final readonly class WbsItemDTO
{
    public function __construct(
        public int $projectId,
        public ?int $parentId,
        public string $name,
        public int $sequence,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: (int) $data['project_id'],
            parentId: isset($data['parent_id']) ? (int) $data['parent_id'] : null,
            name: $data['name'],
            sequence: (int) ($data['sequence'] ?? 0),
        );
    }

    public function toArray(): array
    {
        return [
            'project_id' => $this->projectId,
            'parent_id' => $this->parentId,
            'name' => $this->name,
            'sequence' => $this->sequence,
        ];
    }
}
