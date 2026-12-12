<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Services;

use App\Modules\Company\Vendor\DTOs\VendorDTO;
use App\Modules\Company\Vendor\Models\Vendor;
use App\Modules\Company\Vendor\Repositories\VendorRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class VendorService
{
    public function __construct(
        private readonly VendorRepository $repository
    ) {
    }

    public function paginate(
        array $filters = []
    ): LengthAwarePaginator {
        return $this->repository->paginate(
            $filters
        );
    }

    public function find(
        int $id
    ): Vendor {
        $vendor = $this->repository->find($id);

        abort_if(
            !$vendor,
            404,
            'Vendor not found.'
        );

        return $vendor;
    }

    public function create(
        VendorDTO $dto
    ): Vendor {
        return DB::transaction(
            function () use ($dto) {
                $data = $dto->toArray();

                $data['code'] =
                    $this->repository->nextCode();

                return $this->repository->create(
                    $data
                );
            }
        );
    }

    public function update(
        int $id,
        VendorDTO $dto
    ): Vendor {
        $vendor = $this->find($id);

        return $this->repository->update(
            $vendor,
            $dto->toArray()
        );
    }

    public function delete(
        int $id
    ): void {
        $vendor = $this->repository->find($id);

        abort_if(
            !$vendor,
            404,
            'Vendor not found.'
        );

        $this->repository->delete($vendor);
    }

    public function restore(
        int $id
    ): Vendor {
        $vendor = $this->repository->find(
            $id,
            true
        );

        abort_if(
            !$vendor,
            404,
            'Vendor not found.'
        );

        abort_if(
            !$vendor->trashed(),
            422,
            'Vendor is not deleted.'
        );

        $this->repository->restore($vendor);

        return $vendor->refresh();
    }
}
