<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\DTOs;

final readonly class ContractDTO
{
    public function __construct(
        public ?int $projectId,
        public string $partyType, // client | vendor | contractor
        public int $partyId,
        public ?string $startDate,
        public ?string $endDate,
        public ?string $fileUrl,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: isset($data['project_id']) ? (int) $data['project_id'] : null,
            partyType: $data['party_type'],
            partyId: (int) $data['party_id'],
            startDate: $data['start_date'] ?? null,
            endDate: $data['end_date'] ?? null,
            fileUrl: $data['file_url'] ?? null,
        );
    }

    public function toArray(): array
    {
        return [
            'project_id' => $this->projectId,
            'party_type' => $this->partyType,
            'party_id' => $this->partyId,
            'start_date' => $this->startDate,
            'end_date' => $this->endDate,
            'file_url' => $this->fileUrl,
        ];
    }
}
