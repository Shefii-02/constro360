<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\DTOs;

final readonly class ProposalDTO
{
    public function __construct(
        public int $leadId,
        public ?int $boqId,
        public ?string $scopeOfWork,
        public array $commercialSummary,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            leadId: (int) $data['lead_id'],
            boqId: isset($data['boq_id']) ? (int) $data['boq_id'] : null,
            scopeOfWork: $data['scope_of_work'] ?? null,
            commercialSummary: $data['commercial_summary'] ?? [],
        );
    }

    public function toArray(): array
    {
        return [
            'lead_id' => $this->leadId,
            'boq_id' => $this->boqId,
            'scope_of_work' => $this->scopeOfWork,
            'commercial_summary' => $this->commercialSummary,
        ];
    }
}
