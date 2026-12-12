<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Repositories\Contracts;

use App\Modules\Company\Estimation\Models\Boq;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface BoqRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function findOrFail(int $id): Boq;

    public function create(array $data): Boq;

    public function update(Boq $boq, array $data): Boq;

    public function nextBoqCode(): string;

    public function latestVersionFor(string $boqCode): int;
}
