<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\DTOs;

final readonly class RfqDTO
{
    /** @param int[] $vendorIds */
    public function __construct(
        public ?int $projectId,
        public string $title,
        public ?string $dueDate,
        public array $vendorIds,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: isset($data['project_id']) ? (int) $data['project_id'] : null,
            title: $data['title'],
            dueDate: $data['due_date'] ?? null,
            vendorIds: array_map('intval', $data['vendor_ids'] ?? []),
        );
    }
}
