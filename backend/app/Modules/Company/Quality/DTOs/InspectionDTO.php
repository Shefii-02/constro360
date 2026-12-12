<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\DTOs;

final readonly class InspectionDTO
{
    public function __construct(
        public int $projectId,
        public string $type, // material | work | site_audit
        public string $inspectionDate,
        public ?int $inspectorId,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: (int) $data['project_id'],
            type: $data['type'],
            inspectionDate: $data['inspection_date'],
            inspectorId: isset($data['inspector_id']) ? (int) $data['inspector_id'] : null,
        );
    }

    public function toArray(): array
    {
        return [
            'project_id' => $this->projectId,
            'type' => $this->type,
            'inspection_date' => $this->inspectionDate,
            'inspector_id' => $this->inspectorId,
            'status' => 'scheduled',
        ];
    }
}
