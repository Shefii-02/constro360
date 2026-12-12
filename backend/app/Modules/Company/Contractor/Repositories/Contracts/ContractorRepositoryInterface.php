<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Repositories\Contracts;

use App\Modules\Company\Contractor\Models\Contractor;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ContractorRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function findOrFail(int $id): Contractor;

    public function create(array $data): Contractor;
}
