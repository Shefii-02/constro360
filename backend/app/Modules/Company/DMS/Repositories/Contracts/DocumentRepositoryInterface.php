<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Repositories\Contracts;

use App\Modules\Company\DMS\Models\Document;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface DocumentRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function findOrFail(int $id): Document;

    public function create(array $data): Document;
}
