<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\CRM\DTOs\ClientDTO;
use App\Modules\Company\CRM\Http\Requests\StoreClientRequest;
use App\Modules\Company\CRM\Http\Resources\ClientResource;
use App\Modules\Company\CRM\Models\Client;
use App\Modules\Company\CRM\Services\ClientService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class ClientController extends Controller
{
    public function __construct(private readonly ClientService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $clients = $this->service->list($request->only(['search', 'status', 'type', 'per_page']));

        return ClientResource::collection($clients);
    }

    public function store(StoreClientRequest $request): JsonResponse
    {
        $client = $this->service->create(ClientDTO::fromArray($request->validated()));

        return (new ClientResource($client))->response()->setStatusCode(201);
    }

    public function show(Client $client): ClientResource
    {
        return new ClientResource($this->service->find($client->id));
    }

    public function update(StoreClientRequest $request, Client $client): ClientResource
    {
        $updated = $this->service->update($client, ClientDTO::fromArray($request->validated()));

        return new ClientResource($updated);
    }
}
