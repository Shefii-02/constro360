<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Repositories\Contracts;

use App\Modules\Company\Vendor\Models\Rfq;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface RfqRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function findOrFail(int $id): Rfq;

    public function create(array $data): Rfq;
}
