<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\DTOs;

final readonly class BudgetDTO
{
    public function __construct(
        public ?int $projectId,
        public int $boqId,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: isset($data['project_id']) ? (int) $data['project_id'] : null,
            boqId: (int) $data['boq_id'],
        );
    }
}
