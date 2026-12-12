<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Repositories\Contracts;

use App\Modules\Company\Finance\Models\Invoice;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface InvoiceRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function findOrFail(int $id): Invoice;

    public function create(array $data): Invoice;

    public function update(Invoice $invoice, array $data): Invoice;

    public function nextInvoiceNumber(): string;
}
