<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Repositories\Contracts;

use App\Modules\Company\Labour\Models\Labourer;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface LabourerRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function findOrFail(int $id): Labourer;

    public function create(array $data): Labourer;
}
