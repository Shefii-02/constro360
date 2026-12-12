<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Vendor\DTOs\VendorCategoryDTO;
use App\Modules\Company\Vendor\Http\Requests\StoreVendorCategoryRequest;
use App\Modules\Company\Vendor\Http\Requests\UpdateVendorCategoryRequest;
use App\Modules\Company\Vendor\Http\Resources\VendorCategoryResource;
use App\Modules\Company\Vendor\Services\VendorCategoryService;
use Illuminate\Http\Request;

class VendorCategoryController extends Controller
{
    public function __construct(
        private readonly VendorCategoryService $service
    ) {
    }

    public function index(
        Request $request
    ) {
        $categories =
            $this->service->paginate(
                $request->only([
                    'search',
                    'status',
                    'page',
                    'per_page',
                ])
            );

        return VendorCategoryResource::collection(
            $categories
        );
    }

    public function show(
        int $vendorCategory
    ) {
        return new VendorCategoryResource(
            $this->service->find(
                $vendorCategory
            )
        );
    }

    public function store(
        StoreVendorCategoryRequest $request
    ) {
        $category =
            $this->service->create(
                VendorCategoryDTO::fromArray(
                    $request->validated()
                )
            );

        return new VendorCategoryResource(
            $category
        );
    }

    public function update(
        UpdateVendorCategoryRequest $request,
        int $vendorCategory
    ) {
        $existing =
            $this->service->find(
                $vendorCategory
            );

        $data = array_merge(
            [
                'name' =>
                    $existing->name,

                'description' =>
                    $existing->description,

                'status' =>
                    $existing->status,
            ],
            $request->validated()
        );

        $category =
            $this->service->update(
                $vendorCategory,
                VendorCategoryDTO::fromArray(
                    $data
                )
            );

        return new VendorCategoryResource(
            $category
        );
    }

    public function destroy(
        int $vendorCategory
    ) {
        $this->service->delete(
            $vendorCategory
        );

        return response()->json([
            'message' =>
                'Vendor category deleted successfully.',
        ]);
    }

    public function restore(
        int $vendorCategory
    ) {
        return new VendorCategoryResource(
            $this->service->restore(
                $vendorCategory
            )
        );
    }
}
