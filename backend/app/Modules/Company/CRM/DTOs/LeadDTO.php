<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\DTOs;

/**
 * Immutable data carrier between the HTTP layer and the Service layer.
 * Keeps the Service ignorant of Request objects (and therefore reusable
 * from CLI commands, queued jobs, or other modules that create leads).
 */
final readonly class LeadDTO
{
    public function __construct(
        public string $name,
        public string $phone,
        public ?string $email,
        public ?int $sourceId,
        public ?int $campaignId,
        public string $inquiryType,
        public ?float $estimatedValue,
        public ?int $assignedTo,
        public ?string $notes,
        public ?int $createdBy = null,
        public ?int $assignedEmployeeId = null,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            name: $data['name'],
            phone: $data['phone'],
            email: $data['email'] ?? null,
            sourceId: isset($data['source_id']) ? (int) $data['source_id'] : null,
            campaignId: isset($data['campaign_id']) ? (int) $data['campaign_id'] : null,
            inquiryType: $data['inquiry_type'],
            estimatedValue: isset($data['estimated_value']) ? (float) $data['estimated_value'] : null,
            assignedTo: isset($data['assigned_to']) ? (int) $data['assigned_to'] : null,
            notes: $data['notes'] ?? null,
            createdBy: isset($data['created_by']) ? (int) $data['created_by'] : null,
            assignedEmployeeId: isset($data['assigned_employee_id']) ? (int) $data['assigned_employee_id'] : null,
        );
    }

    public function toArray(): array
    {
        return array_filter([
            'name' => $this->name,
            'phone' => $this->phone,
            'email' => $this->email,
            'source_id' => $this->sourceId,
            'campaign_id' => $this->campaignId,
            'inquiry_type' => $this->inquiryType,
            'estimated_value' => $this->estimatedValue,
            'assigned_to' => $this->assignedTo,
            'notes' => $this->notes,
            'created_by' => $this->createdBy,
            'assigned_employee_id' => $this->assignedEmployeeId,
        ], static fn ($value) => $value !== null);
    }
}
