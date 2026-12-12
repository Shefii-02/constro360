<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Repositories\Contracts;

use App\Modules\Company\Vendor\Models\Vendor;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface VendorRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function findOrFail(int $id): Vendor;

    public function create(array $data): Vendor;

    public function update(Vendor $vendor, array $data): Vendor;
}
