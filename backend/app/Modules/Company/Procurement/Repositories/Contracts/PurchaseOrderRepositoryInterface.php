<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Repositories\Contracts;

use App\Modules\Company\Procurement\Models\PurchaseOrder;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface PurchaseOrderRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function findOrFail(int $id): PurchaseOrder;

    public function create(array $data): PurchaseOrder;

    public function update(PurchaseOrder $po, array $data): PurchaseOrder;

    public function nextPoNumber(): string;
}
