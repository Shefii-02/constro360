<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\DTOs;

final readonly class ProjectDTO
{
    public function __construct(
        public int $clientId,
        public ?int $proposalId,
        public string $name,
        public ?string $siteAddress,
        public ?string $startDate,
        public ?string $endDate,
        public ?int $budgetId,
        public ?int $projectManagerId,
        public string $status = 'planning',
        public ?float $contractValue = null,
        public ?float $budgetAmount = null,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            clientId: (int) $data['client_id'],
            proposalId: isset($data['proposal_id']) ? (int) $data['proposal_id'] : null,
            name: $data['name'],
            siteAddress: $data['site_address'] ?? null,
            startDate: $data['start_date'] ?? null,
            endDate: $data['end_date'] ?? null,
            budgetId: isset($data['budget_id']) ? (int) $data['budget_id'] : null,
            projectManagerId: isset($data['project_manager_id']) ? (int) $data['project_manager_id'] : null,
            status: $data['status'] ?? 'planning',
            contractValue: isset($data['contract_value']) ? (float) $data['contract_value'] : null,
            budgetAmount: isset($data['budget']) ? (float) $data['budget'] : null,
        );
    }

    public function toArray(): array
    {
        return [
            'client_id' => $this->clientId,
            'proposal_id' => $this->proposalId,
            'name' => $this->name,
            'site_address' => $this->siteAddress,
            'start_date' => $this->startDate,
            'end_date' => $this->endDate,
            'budget_id' => $this->budgetId,
            'project_manager_id' => $this->projectManagerId,
            'status' => $this->status,
            'contract_value' => $this->contractValue,
        ];
    }
}
