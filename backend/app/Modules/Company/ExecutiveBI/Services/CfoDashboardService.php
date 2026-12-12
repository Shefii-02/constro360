<?php

declare(strict_types=1);

namespace App\Modules\Company\ExecutiveBI\Services;

use App\Modules\Company\Finance\Models\Invoice;
use App\Modules\Company\Procurement\Models\PurchaseOrder;

final class CfoDashboardService
{
    public function summary(): array
    {
        $invoices = Invoice::query()->whereIn('status', ['sent', 'partially_paid', 'overdue'])->get();
        $receivables = $invoices->sum(fn (Invoice $inv) => $inv->balanceDue());

        // Payable exposure: POs not yet completed, net of whatever's already been billed via GRN.
        $payables = (float) PurchaseOrder::query()
            ->whereIn('status', ['sent', 'acknowledged', 'partially_received'])
            ->sum('total_amount');

        return [
            'total_receivables' => round($receivables, 2),
            'overdue_invoices_count' => Invoice::query()->where('status', 'overdue')->count(),
            'open_purchase_order_value' => $payables,
        ];
    }
}
