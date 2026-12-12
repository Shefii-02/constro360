<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Equipment\DTOs\EquipmentRateDTO;
use App\Modules\Company\Equipment\Http\Requests\StoreEquipmentRateRequest;
use App\Modules\Company\Equipment\Http\Resources\EquipmentRateResource;
use App\Modules\Company\Equipment\Services\EquipmentRateService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class EquipmentRateController extends Controller
{
    public function __construct(
        private readonly EquipmentRateService $service
    ) {}

    public function index(
        int $equipment
    ): AnonymousResourceCollection {
        return EquipmentRateResource::collection(
            $this->service->list(
                $equipment
            )
        );
    }

    public function store(
        StoreEquipmentRateRequest $request,
        int $equipment
    ): EquipmentRateResource {
        return new EquipmentRateResource(
            $this->service->create(
                EquipmentRateDTO::fromArray(
                    $request->validated(),
                    $equipment
                )
            )
        );
    }
}
