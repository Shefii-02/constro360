<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Vendor\DTOs\VendorDTO;
use App\Modules\Company\Vendor\Http\Requests\StoreVendorRequest;
use App\Modules\Company\Vendor\Http\Requests\UpdateVendorRequest;
use App\Modules\Company\Vendor\Http\Resources\VendorResource;
use App\Modules\Company\Vendor\Services\VendorService;
use Illuminate\Http\Request;

class VendorController extends Controller
{
    public function __construct(
        private readonly VendorService $service
    ) {
    }

    public function index(
        Request $request
    ) {
        $vendors = $this->service->paginate(
            $request->only([
                'search',
                'category_id',
                'status',
                'page',
                'per_page',
            ])
        );

        return VendorResource::collection(
            $vendors
        );
    }

    public function show(
        int $vendor
    ) {
        return new VendorResource(
            $this->service->find($vendor)
        );
    }

    public function store(
        StoreVendorRequest $request
    ) {
        $vendor = $this->service->create(
            VendorDTO::fromArray(
                $request->validated()
            )
        );

        return new VendorResource(
            $vendor->load('category')
        );
    }

    public function update(
        UpdateVendorRequest $request,
        int $vendor
    ) {
        $existing = $this->service->find(
            $vendor
        );

        $data = array_merge(
            [
                'name' => $existing->name,
                'category_id' => $existing->category_id,
                'status' => $existing->status,
            ],
            $request->validated()
        );

        $updated = $this->service->update(
            $vendor,
            VendorDTO::fromArray($data)
        );

        return new VendorResource(
            $updated->load('category')
        );
    }

    public function destroy(
        int $vendor
    ) {
        $this->service->delete($vendor);

        return response()->json([
            'message' => 'Vendor deleted successfully.',
        ]);
    }

    public function restore(
        int $vendor
    ) {
        return new VendorResource(
            $this->service->restore($vendor)
        );
    }
}
