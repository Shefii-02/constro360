<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Repositories\Contracts;

use App\Modules\Company\Quality\Models\Inspection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface InspectionRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function findOrFail(int $id): Inspection;

    public function create(array $data): Inspection;
}
