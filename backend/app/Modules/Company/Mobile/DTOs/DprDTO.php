<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\DTOs;

final readonly class DprDTO
{
    public function __construct(
        public int $projectId,
        public string $reportDate,
        public ?string $weather,
        public int $labourCount,
        public ?string $progressSummary,
        public ?string $issuesSummary,
        public ?float $temperatureC = null,
        public ?string $nextDayPlan = null,
        public array $materials = [],
        public array $hindrances = [],
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: (int) $data['project_id'],
            reportDate: $data['report_date'],
            weather: $data['weather'] ?? null,
            labourCount: (int) ($data['labour_count'] ?? 0),
            progressSummary: $data['progress_summary'] ?? null,
            issuesSummary: $data['issues_summary'] ?? null,
            temperatureC: isset($data['temperature_c']) ? (float) $data['temperature_c'] : null,
            nextDayPlan: $data['next_day_plan'] ?? null,
            materials: $data['materials'] ?? [],
            hindrances: $data['hindrances'] ?? [],
        );
    }

    public function toArray(): array
    {
        return [
            'project_id' => $this->projectId,
            'report_date' => $this->reportDate,
            'weather' => $this->weather,
            'labour_count' => $this->labourCount,
            'progress_summary' => $this->progressSummary,
            'issues_summary' => $this->issuesSummary,
            'temperature_c' => $this->temperatureC,
            'next_day_plan' => $this->nextDayPlan,
            'status' => 'draft',
        ];
    }
}
