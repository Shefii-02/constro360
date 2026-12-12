<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Services;

use App\Modules\Company\Contractor\DTOs\RunningBillDTO;
use App\Modules\Company\Contractor\Models\RunningBill;
use App\Modules\Company\Contractor\Models\WorkOrder;
use Illuminate\Validation\ValidationException;

/**
 * A claimed amount can exceed a bill's own line, but the total across all
 * approved bills can never exceed the work order's contracted value —
 * this is the guard that stops double-billing the same scope of work.
 */
final class RunningBillService
{
    public function submit(RunningBillDTO $dto): RunningBill
    {
        $workOrder = WorkOrder::query()->findOrFail($dto->workOrderId);

        if ($workOrder->status !== 'active') {
            throw ValidationException::withMessages(['work_order_id' => "This work order is {$workOrder->status} and cannot take new bills."]);
        }

        // Approved and paid bills plus claims still waiting for a decision all count against the contract value.
        $available = round((float) $workOrder->value - $workOrder->totalBilled() - $workOrder->pendingClaims(), 2);
        if ($dto->amountClaimed > $available + 0.001) {
            throw ValidationException::withMessages([
                'amount_claimed' => sprintf('This bill (%.2f) is more than what is left on the work order (%.2f of %.2f).', $dto->amountClaimed, max(0, $available), (float) $workOrder->value),
            ]);
        }

        return $workOrder->runningBills()->create([
            'bill_number' => $this->nextBillNumber($workOrder),
            'period' => $dto->period,
            'amount_claimed' => $dto->amountClaimed,
            'status' => 'submitted',
            'submitted_at' => now(),
        ]);
    }

    public function approve(RunningBill $bill, ?float $approvedAmount = null, array $deductions = []): RunningBill
    {
        if ($bill->status !== 'submitted') {
            throw ValidationException::withMessages(['status' => "Only a submitted bill can be approved (this one is {$bill->status})."]);
        }

        $workOrder = $bill->workOrder;
        $amount = $approvedAmount ?? (float) $bill->amount_claimed;

        if ($amount > $workOrder->remainingValue()) {
            throw ValidationException::withMessages([
                'amount_approved' => sprintf(
                    'Approved amount (%.2f) would exceed the work order\'s remaining value (%.2f).',
                    $amount,
                    $workOrder->remainingValue()
                ),
            ]);
        }

        // Net payable = approved value less retention, TDS and any other deductions.
        $retentionPct = (float) ($deductions['retention_percent'] ?? $workOrder->retention_percent ?? 0);
        $tdsPct = (float) ($deductions['tds_percent'] ?? $workOrder->tds_percent ?? 0);
        $other = round((float) ($deductions['other_deductions'] ?? 0), 2);
        $retention = round($amount * $retentionPct / 100, 2);
        $tds = round($amount * $tdsPct / 100, 2);
        $net = round($amount - $retention - $tds - $other, 2);
        if ($net < 0) {
            throw ValidationException::withMessages(['other_deductions' => 'Deductions are more than the approved amount.']);
        }

        $bill->update([
            'amount_approved' => $amount,
            'retention_percent' => $retentionPct, 'retention_amount' => $retention,
            'tds_percent' => $tdsPct, 'tds_amount' => $tds,
            'other_deductions' => $other, 'net_payable' => $net,
            'status' => 'approved',
        ]);

        return $bill->fresh();
    }

    public function markPaid(RunningBill $bill): RunningBill
    {
        if ($bill->status !== 'approved') {
            throw ValidationException::withMessages(['status' => 'Only an approved bill can be marked paid.']);
        }

        $bill->update(['status' => 'paid']);

        return $bill->fresh();
    }

    private function nextBillNumber(WorkOrder $workOrder): string
    {
        $count = $workOrder->runningBills()->count() + 1;

        return sprintf('RB-%d-%02d', $workOrder->id, $count);
    }
}
