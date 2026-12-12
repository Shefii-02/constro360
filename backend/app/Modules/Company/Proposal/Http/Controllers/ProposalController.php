<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Proposal\DTOs\ProposalDTO;
use App\Modules\Company\Proposal\Http\Requests\StoreProposalRequest;
use App\Modules\Company\Proposal\Http\Resources\ProposalResource;
use App\Modules\Company\Proposal\Models\Proposal;
use App\Modules\Company\Proposal\Services\ProposalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class ProposalController extends Controller
{
    public function __construct(private readonly ProposalService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return ProposalResource::collection($this->service->list($request->only(['lead_id', 'status'])));
    }

    public function store(StoreProposalRequest $request): JsonResponse
    {
        $proposal = $this->service->create(ProposalDTO::fromArray($request->validated()), $request->user());

        return (new ProposalResource($proposal))->response()->setStatusCode(201);
    }

    public function show(Proposal $proposal): ProposalResource
    {
        return new ProposalResource($this->service->find($proposal->id));
    }

    public function storeRevision(StoreProposalRequest $request, Proposal $proposal): JsonResponse
    {
        $revision = $this->service->createRevision($proposal, ProposalDTO::fromArray($request->validated()), $request->user());

        return (new ProposalResource($revision))->response()->setStatusCode(201);
    }

    public function send(Proposal $proposal): ProposalResource
    {
        return new ProposalResource($this->service->send($proposal));
    }
}
