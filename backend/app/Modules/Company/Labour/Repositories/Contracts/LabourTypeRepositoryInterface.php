<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Repositories\Contracts;

use App\Modules\Company\Labour\Models\LabourType;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface LabourTypeRepositoryInterface
{
    public function paginate(
        array $filters,
        int $perPage = 20
    ): LengthAwarePaginator;

    public function findOrFail(
        int $id
    ): LabourType;

    public function create(
        array $data
    ): LabourType;

    public function update(
        int $id,
        array $data
    ): LabourType;

    public function delete(
        int $id
    ): bool;

    public function restore(
        int $id
    ): LabourType;
}
