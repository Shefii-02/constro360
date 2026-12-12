<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Estimation\DTOs\BoqDTO;
use App\Modules\Company\Estimation\Http\Requests\StoreBoqItemRequest;
use App\Modules\Company\Estimation\Http\Requests\StoreBoqRequest;
use App\Modules\Company\Estimation\Http\Requests\UpdateBoqRequest;
use App\Modules\Company\Estimation\Http\Resources\BoqItemResource;
use App\Modules\Company\Estimation\Models\BoqItem;
use App\Modules\Company\Estimation\Http\Resources\BoqResource;
use App\Modules\Company\Estimation\Models\Boq;
use App\Modules\Company\Estimation\Services\BoqService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class BoqController extends Controller
{
    public function __construct(private readonly BoqService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return BoqResource::collection(
            $this->service->list($request->only(['project_id', 'lead_id', 'status', 'search']))
        );
    }

    public function store(StoreBoqRequest $request): JsonResponse
    {
        $boq = $this->service->create(BoqDTO::fromArray($request->validated()), $request->user());

        return (new BoqResource($boq))->response()->setStatusCode(201);
    }

    public function show(Boq $boq): BoqResource
    {
        return new BoqResource($this->service->find($boq->id));
    }

    public function update(UpdateBoqRequest $request, Boq $boq): BoqResource
    {
        return new BoqResource($this->service->update($boq, $request->validated()));
    }

    public function destroy(Boq $boq): JsonResponse
    {
        $this->service->delete($boq);

        return response()->json(null, 204);
    }

    public function items(Boq $boq): AnonymousResourceCollection
    {
        return BoqItemResource::collection($boq->items()->orderBy('id')->get());
    }

    public function storeItem(StoreBoqItemRequest $request, Boq $boq): JsonResponse
    {
        return (new BoqItemResource($this->service->addItem($boq, $request->validated())))->response()->setStatusCode(201);
    }

    public function updateItem(StoreBoqItemRequest $request, BoqItem $boqItem): BoqItemResource
    {
        return new BoqItemResource($this->service->updateItem($boqItem, $request->validated()));
    }

    public function destroyItem(BoqItem $boqItem): JsonResponse
    {
        $this->service->deleteItem($boqItem);

        return response()->json(null, 204);
    }

    public function storeRevision(StoreBoqRequest $request, Boq $boq): JsonResponse
    {
        $revision = $this->service->createRevision($boq, BoqDTO::fromArray($request->validated()), $request->user());

        return (new BoqResource($revision))->response()->setStatusCode(201);
    }

    /** Sends the BOQ into the approval workflow instead of approving it directly. */
    public function submitForApproval(Request $request, Boq $boq): JsonResponse
    {
        if ($boq->status !== 'draft') {
            throw \Illuminate\Validation\ValidationException::withMessages(['status' => 'Only a draft BOQ can be sent for approval.']);
        }
        if (! $boq->items()->exists()) {
            throw \Illuminate\Validation\ValidationException::withMessages(['status' => 'Add at least one line before sending this BOQ for approval.']);
        }
        if (! $boq->project_id && ! $boq->lead_id) {
            throw \Illuminate\Validation\ValidationException::withMessages(['status' => 'Link this BOQ to a project or a lead before sending it for approval.']);
        }
        $id = app(\App\Modules\Company\ApprovalWorkflow\Support\ApprovalEngine::class)->submit($request->user(), 'boq', $boq->id, null, $request->input('reason'));

        return response()->json(['data' => ['approval_request_id' => $id, 'message' => 'Sent for approval.']], 201);
    }

    public function approve(Boq $boq): BoqResource
    {
        return new BoqResource($this->service->approve($boq));
    }
}
