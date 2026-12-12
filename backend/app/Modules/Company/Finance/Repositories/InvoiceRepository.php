<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Repositories;

use App\Modules\Company\Finance\Models\Invoice;
use App\Modules\Company\Finance\Repositories\Contracts\InvoiceRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class InvoiceRepository implements InvoiceRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator
    {
        return Invoice::query()
            ->with(['client', 'project:id,name,project_code'])
            ->when($filters['project_id'] ?? null, fn ($q, $id) => $q->where('project_id', $id))
            ->when($filters['client_id'] ?? null, fn ($q, $id) => $q->where('client_id', $id))
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when($filters['search'] ?? null, fn ($q, $s) => $q->where('invoice_number', 'like', "%{$s}%"))
            ->latest('id')
            ->paginate($perPage);
    }

    public function findOrFail(int $id): Invoice
    {
        return Invoice::query()->with(['client', 'payments', 'items', 'project:id,name,project_code'])->findOrFail($id);
    }

    public function create(array $data): Invoice
    {
        return Invoice::query()->create($data);
    }

    public function update(Invoice $invoice, array $data): Invoice
    {
        $invoice->update($data);

        return $invoice->fresh(['client', 'payments']);
    }

    public function nextInvoiceNumber(): string
    {
        $year = date('Y');
        $count = Invoice::query()->where('invoice_number', 'like', "INV-{$year}-%")->count() + 1;

        return sprintf('INV-%s-%04d', $year, $count);
    }
}
