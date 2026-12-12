<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\DTOs;

final readonly class ExpenseDTO
{
    public function __construct(
        public int $projectId,
        public ?int $costCenterId,
        public string $category,
        public float $amount,
        public string $expenseDate,
        public ?string $description = null,
        public ?string $vendorName = null,
        public ?string $billNo = null,
        public string $paymentMode = 'cash',
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            projectId: (int) $data['project_id'],
            costCenterId: isset($data['cost_center_id']) ? (int) $data['cost_center_id'] : null,
            category: $data['category'],
            amount: (float) $data['amount'],
            expenseDate: $data['expense_date'],
            description: $data['description'] ?? null,
            vendorName: $data['vendor_name'] ?? null,
            billNo: $data['bill_no'] ?? null,
            paymentMode: $data['payment_mode'] ?? 'cash',
        );
    }

    public function toArray(): array
    {
        return [
            'project_id' => $this->projectId,
            'cost_center_id' => $this->costCenterId,
            'category' => $this->category,
            'amount' => $this->amount,
            'expense_date' => $this->expenseDate,
            'description' => $this->description,
            'vendor_name' => $this->vendorName,
            'bill_no' => $this->billNo,
            'payment_mode' => $this->paymentMode,
            'status' => 'pending',
        ];
    }
}
