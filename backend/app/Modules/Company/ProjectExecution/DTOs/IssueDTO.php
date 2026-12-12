<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\DTOs;

final readonly class IssueDTO
{
    public function __construct(
        public int $projectId,
        public string $title,
        public ?string $description,
        public string $severity,
        public ?int $assignedTo,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: (int) $data['project_id'],
            title: $data['title'],
            description: $data['description'] ?? null,
            severity: $data['severity'] ?? 'medium',
            assignedTo: isset($data['assigned_to']) ? (int) $data['assigned_to'] : null,
        );
    }

    public function toArray(): array
    {
        return [
            'project_id' => $this->projectId,
            'title' => $this->title,
            'description' => $this->description,
            'severity' => $this->severity,
            'assigned_to' => $this->assignedTo,
            'status' => 'open',
        ];
    }
}
