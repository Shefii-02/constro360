<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Repositories\Contracts;

use App\Modules\Company\Inventory\Models\MaterialMaster;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface MaterialRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function findOrFail(int $id): MaterialMaster;

    public function create(array $data): MaterialMaster;

    public function update(int $id, array $data): MaterialMaster;

    public function delete(int $id): bool;
}
