<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\DTOs;

final readonly class CorrectiveActionDTO
{
    public function __construct(
        public string $actionDescription,
        public ?int $assignedTo,
        public ?string $dueDate,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            actionDescription: $data['action_description'],
            assignedTo: isset($data['assigned_to']) ? (int) $data['assigned_to'] : null,
            dueDate: $data['due_date'] ?? null,
        );
    }

    public function toArray(): array
    {
        return [
            'action_description' => $this->actionDescription,
            'assigned_to' => $this->assignedTo,
            'due_date' => $this->dueDate,
            'status' => 'pending',
        ];
    }
}
