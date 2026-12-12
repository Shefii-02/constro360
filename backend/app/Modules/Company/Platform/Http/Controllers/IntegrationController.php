<?php

declare(strict_types=1);

namespace App\Modules\Company\Platform\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Platform\DTOs\IntegrationDTO;
use App\Modules\Company\Platform\Http\Requests\StoreIntegrationRequest;
use App\Modules\Company\Platform\Http\Resources\IntegrationResource;
use App\Modules\Company\Platform\Models\Integration;
use App\Modules\Company\Platform\Services\IntegrationService;
use Illuminate\Http\JsonResponse;

final class IntegrationController extends Controller
{
    public function __construct(private readonly IntegrationService $service) {}

    public function store(StoreIntegrationRequest $request): JsonResponse
    {
        $integration = $this->service->connect(IntegrationDTO::fromArray($request->validated()));

        return (new IntegrationResource($integration))->response()->setStatusCode(201);
    }

    public function disconnect(Integration $integration): IntegrationResource
    {
        return new IntegrationResource($this->service->disconnect($integration));
    }
}
