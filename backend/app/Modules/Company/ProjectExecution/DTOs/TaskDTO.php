<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\DTOs;

final readonly class TaskDTO
{
    public function __construct(
        public int $projectId,
        public ?int $assignedTo,
        public string $title,
        public ?string $description,
        public ?string $dueDate,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: (int) $data['project_id'],
            assignedTo: isset($data['assigned_to']) ? (int) $data['assigned_to'] : null,
            title: $data['title'],
            description: $data['description'] ?? null,
            dueDate: $data['due_date'] ?? null,
        );
    }

    public function toArray(): array
    {
        return [
            'project_id' => $this->projectId,
            'assigned_to' => $this->assignedTo,
            'title' => $this->title,
            'description' => $this->description,
            'due_date' => $this->dueDate,
            'status' => 'open',
        ];
    }
}
