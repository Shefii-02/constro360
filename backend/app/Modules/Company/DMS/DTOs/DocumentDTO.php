<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\DTOs;

final readonly class DocumentDTO
{
    public function __construct(
        public ?int $projectId,
        public string $category, // drawing | boq | spec | contract
        public string $title,
        public string $fileUrl,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: isset($data['project_id']) ? (int) $data['project_id'] : null,
            category: $data['category'],
            title: $data['title'],
            fileUrl: $data['file_url'],
        );
    }
}
