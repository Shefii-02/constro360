<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Repositories\Contracts;

use App\Modules\Company\Labour\Models\LabourRate;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface LabourRateRepositoryInterface
{
    public function paginate(
        array $filters,
        int $perPage = 20
    ): LengthAwarePaginator;

    public function findOrFail(int $id): LabourRate;

    public function create(array $data): LabourRate;

    public function update(
        int $id,
        array $data
    ): LabourRate;

    public function delete(int $id): bool;
}
