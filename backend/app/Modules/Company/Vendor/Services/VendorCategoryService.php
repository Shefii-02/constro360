<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Services;

use App\Modules\Company\Vendor\DTOs\VendorCategoryDTO;
use App\Modules\Company\Vendor\Models\VendorCategory;
use App\Modules\Company\Vendor\Repositories\VendorCategoryRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class VendorCategoryService
{
    public function __construct(
        private readonly VendorCategoryRepository $repository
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
    ): VendorCategory {
        $category = $this->repository->find($id);

        abort_if(
            !$category,
            404,
            'Vendor category not found.'
        );

        return $category;
    }

    public function create(
        VendorCategoryDTO $dto
    ): VendorCategory {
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
        VendorCategoryDTO $dto
    ): VendorCategory {
        $category = $this->find($id);

        return $this->repository->update(
            $category,
            $dto->toArray()
        );
    }

    public function delete(
        int $id
    ): void {
        $category = $this->find($id);

        if (
            $category->vendors()->exists()
        ) {
            abort(
                422,
                'Cannot delete a vendor category that is being used by vendors.'
            );
        }

        $this->repository->delete($category);
    }

    public function restore(
        int $id
    ): VendorCategory {
        $category = $this->repository->find(
            $id,
            true
        );

        abort_if(
            !$category,
            404,
            'Vendor category not found.'
        );

        abort_if(
            !$category->trashed(),
            422,
            'Vendor category is not deleted.'
        );

        $this->repository->restore($category);

        return $category->refresh();
    }
}
