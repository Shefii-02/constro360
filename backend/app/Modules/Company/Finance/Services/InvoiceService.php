<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Services;

use App\Modules\Company\CRM\Models\Client;

use App\Modules\Company\Finance\DTOs\InvoiceDTO;
use App\Modules\Company\Finance\DTOs\PaymentDTO;
use App\Modules\Company\Finance\Models\Invoice;
use App\Modules\Company\ProjectExecution\Models\Project;
use App\Modules\Company\Finance\Repositories\Contracts\InvoiceRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Payment recording is the important part: a payment can never push the
 * cumulative total above the invoice amount, and the invoice's status is
 * always derived from actual payments recorded — never set directly by a
 * client request. Same "server owns the state transition" principle as
 * PO completion and running-bill approval elsewhere in this codebase.
 */
final class InvoiceService
{
    public function __construct(private readonly InvoiceRepositoryInterface $invoices) {}

    public function list(array $filters): LengthAwarePaginator
    {
        return $this->invoices->paginate($filters);
    }

    public function find(int $id): Invoice
    {
        return $this->invoices->findOrFail($id);
    }

    /** The invoiced client must be the one that owns the project. */
    private function assertClientOwnsProject(int $projectId, int $clientId): void
    {
        $owner = Project::query()->whereKey($projectId)->value('client_id');

        if ($owner === null || (int) $owner !== $clientId) {
            throw ValidationException::withMessages([
                'client_id' => 'The selected client does not own this project.',
            ]);
        }
    }

    public function create(InvoiceDTO $dto): Invoice
    {
        $this->assertClientOwnsProject($dto->projectId, $dto->clientId);

        return $this->invoices->create([
            'project_id' => $dto->projectId,
            'client_id' => $dto->clientId,
            'invoice_number' => $this->invoices->nextInvoiceNumber(),
            'invoice_date' => now()->toDateString(),
            'supply_type' => 'exempt',
            'amount' => $dto->amount,
            'subtotal' => $dto->amount,
            'due_date' => $dto->dueDate,
            'status' => 'draft',
        ]);
    }

    /**
     * Creates a GST tax invoice from line items. Supply type follows the
     * GST rule: client in the company's state -> CGST + SGST (half each);
     * any other state -> IGST. A client without a GSTIN is treated as
     * being in the company's state unless place_of_supply says otherwise.
     * Retention (held back by the client until defects liability ends) is
     * deducted from the payable total.
     *
     * @param  array<int, array{description:string, hsn_sac?:string, quantity:float, unit?:string, rate:float, gst_rate?:float}>  $items
     */
    public function createTaxInvoice(array $header, array $items): Invoice
    {
        $this->assertClientOwnsProject((int) $header['project_id'], (int) $header['client_id']);

        $client = Client::query()->findOrFail($header['client_id']);
        $companyState = (string) config('finance.company_state_code');
        $placeOfSupply = $header['place_of_supply']
            ?? ($client->gstin ? substr($client->gstin, 0, 2) : $companyState);
        $supplyType = ($header['exempt'] ?? false)
            ? 'exempt'
            : ($placeOfSupply === $companyState ? 'intra_state' : 'inter_state');

        $lines = [];
        $subtotal = 0.0;
        $tax = 0.0;
        foreach ($items as $item) {
            $taxable = round((float) $item['quantity'] * (float) $item['rate'], 2);
            $rate = $supplyType === 'exempt' ? 0.0 : (float) ($item['gst_rate'] ?? config('finance.default_gst_rate'));
            $lineTax = round($taxable * $rate / 100, 2);
            $subtotal += $taxable;
            $tax += $lineTax;
            $lines[] = [
                'description' => $item['description'],
                'hsn_sac' => $item['hsn_sac'] ?? null,
                'quantity' => $item['quantity'],
                'unit' => $item['unit'] ?? null,
                'rate' => $item['rate'],
                'gst_rate' => $rate,
                'taxable_amount' => $taxable,
                'tax_amount' => $lineTax,
            ];
        }

        $cgst = $sgst = $igst = 0.0;
        if ($supplyType === 'intra_state') {
            $cgst = round($tax / 2, 2);
            $sgst = round($tax - $cgst, 2);
        } elseif ($supplyType === 'inter_state') {
            $igst = round($tax, 2);
        }
        $retention = round((float) ($header['retention_amount'] ?? 0), 2);
        $total = round($subtotal + $cgst + $sgst + $igst - $retention, 2);
        if ($total <= 0) {
            throw ValidationException::withMessages(['retention_amount' => 'Retention cannot exceed the invoice value.']);
        }

        return DB::transaction(function () use ($header, $client, $placeOfSupply, $supplyType, $subtotal, $cgst, $sgst, $igst, $retention, $total, $lines) {
            $invoice = $this->invoices->create([
                'project_id' => $header['project_id'],
                'client_id' => $client->id,
                'invoice_number' => $this->invoices->nextInvoiceNumber(),
                'invoice_date' => $header['invoice_date'] ?? now()->toDateString(),
                'supply_type' => $supplyType,
                'place_of_supply' => $placeOfSupply,
                'subtotal' => round($subtotal, 2),
                'cgst' => $cgst,
                'sgst' => $sgst,
                'igst' => $igst,
                'retention_amount' => $retention,
                'amount' => $total,
                'due_date' => $header['due_date'] ?? null,
                'notes' => $header['notes'] ?? null,
                'status' => 'draft',
            ]);
            $invoice->items()->createMany($lines);

            return $invoice->load(['items', 'client']);
        });
    }

    public function send(Invoice $invoice): Invoice
    {
        if ($invoice->status !== 'draft') {
            throw ValidationException::withMessages(['status' => 'Only a draft invoice can be sent.']);
        }

        return $this->invoices->update($invoice, ['status' => 'sent']);
    }

    public function recordPayment(Invoice $invoice, PaymentDTO $dto): Invoice
    {
        if ($dto->amount > $invoice->balanceDue()) {
            throw ValidationException::withMessages([
                'amount' => sprintf(
                    'Payment amount (%.2f) exceeds the outstanding balance (%.2f).',
                    $dto->amount,
                    $invoice->balanceDue()
                ),
            ]);
        }

        return DB::transaction(function () use ($invoice, $dto) {
            $invoice->payments()->create([
                'amount' => $dto->amount,
                'received_date' => $dto->receivedDate,
                'mode' => $dto->mode,
                'reference_no' => $dto->referenceNo,
            ]);

            $newStatus = $invoice->fresh()->balanceDue() <= 0 ? 'paid' : 'partially_paid';

            return $this->invoices->update($invoice, ['status' => $newStatus]);
        });
    }
}
