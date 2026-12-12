<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\DTOs;

final readonly class WorkOrderDTO
{
    public function __construct(
        public int $projectId,
        public int $contractorId,
        public ?string $scopeOfWork,
        public float $value,
        public ?string $startDate,
        public ?string $endDate,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: (int) $data['project_id'],
            contractorId: (int) $data['contractor_id'],
            scopeOfWork: $data['scope_of_work'] ?? null,
            value: (float) $data['value'],
            startDate: $data['start_date'] ?? null,
            endDate: $data['end_date'] ?? null,
        );
    }

    public function toArray(): array
    {
        return [
            'project_id' => $this->projectId,
            'contractor_id' => $this->contractorId,
            'scope_of_work' => $this->scopeOfWork,
            'value' => $this->value,
            'start_date' => $this->startDate,
            'end_date' => $this->endDate,
            'status' => 'active',
        ];
    }
}
