<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\DTOs;

final readonly class WageDTO
{
    public function __construct(
        public int $labourerId,
        public string $periodStart,
        public string $periodEnd,
        public float $baseAmount,
        public float $overtimeAmount,
        public float $deductions,
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            labourerId: (int) $data['labourer_id'],
            periodStart: $data['period_start'],
            periodEnd: $data['period_end'],
            baseAmount: (float) $data['base_amount'],
            overtimeAmount: (float) ($data['overtime_amount'] ?? 0),
            deductions: (float) ($data['deductions'] ?? 0),
        );
    }

    public function netAmount(): float
    {
        return round($this->baseAmount + $this->overtimeAmount - $this->deductions, 2);
    }

    public function toArray(): array
    {
        return [
            'labourer_id' => $this->labourerId,
            'period_start' => $this->periodStart,
            'period_end' => $this->periodEnd,
            'base_amount' => $this->baseAmount,
            'overtime_amount' => $this->overtimeAmount,
            'deductions' => $this->deductions,
            'net_amount' => $this->netAmount(),
            'status' => 'pending',
        ];
    }
}
