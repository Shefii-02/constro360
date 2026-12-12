<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\DTOs;

final readonly class SkillCategoryDTO
{
    public function __construct(
        public string $job_type,
        public string $name,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            job_type: $data['job_type'],
            name: $data['name'],
        );
    }

    public function toArray(): array
    {
        return [
            'job_type' => $this->job_type,
            'name' => $this->name,
        ];
    }
}
