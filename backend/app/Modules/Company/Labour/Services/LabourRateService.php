<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Services;

use App\Modules\Company\Labour\DTOs\LabourRateDTO;
use App\Modules\Company\Labour\Models\LabourRate;
use App\Modules\Company\Labour\Repositories\Contracts\LabourRateRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class LabourRateService
{
    public function __construct(
        private readonly LabourRateRepositoryInterface $rates
    ) {}

    public function list(array $filters): LengthAwarePaginator
    {
        return $this->rates->paginate($filters);
    }

    public function find(int $id): LabourRate
    {
        return $this->rates->findOrFail($id);
    }

    public function create(LabourRateDTO $dto): LabourRate
    {
        return $this->rates->create(
            $dto->toArray()
        );
    }

    public function update(
        int $id,
        array $data
    ): LabourRate {
        return $this->rates->update(
            $id,
            $data
        );
    }

    public function delete(int $id): bool
    {
        return $this->rates->delete($id);
    }
}
