<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Services;

use App\Modules\Company\Contractor\DTOs\ContractorDTO;
use App\Modules\Company\Contractor\Models\Contractor;
use App\Modules\Company\Contractor\Repositories\Contracts\ContractorRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class ContractorService
{
    public function __construct(private readonly ContractorRepositoryInterface $contractors) {}

    public function list(array $filters): LengthAwarePaginator
    {
        return $this->contractors->paginate($filters);
    }

    public function find(int $id): Contractor
    {
        return $this->contractors->findOrFail($id);
    }

    public function register(ContractorDTO $dto): Contractor
    {
        return $this->contractors->create($dto->toArray());
    }
}
