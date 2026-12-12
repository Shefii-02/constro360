<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\DTOs;

final readonly class WorkflowDTO
{
    /** @param ApprovalLevelDTO[] $levels */
    public function __construct(
        public string $moduleName,
        public string $name,
        public array $levels,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            moduleName: $data['module_name'],
            name: $data['name'],
            levels: array_map(fn (array $l) => ApprovalLevelDTO::fromArray($l), $data['levels'] ?? []),
        );
    }
}
