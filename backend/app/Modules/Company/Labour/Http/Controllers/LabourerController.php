<?php

namespace App\Modules\Company\Labour\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Labour\Data\LabourerData;
use App\Modules\Company\Labour\Http\Requests\StoreLabourerRequest;
use App\Modules\Company\Labour\Http\Requests\UpdateLabourerRequest;
use App\Modules\Company\Labour\Http\Resources\LabourerResource;
use App\Modules\Company\Labour\Services\LabourerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LabourerController extends Controller
{
    public function __construct(
        protected LabourerService $service
    ) {}

    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string'],
            'skill_category_id' => ['nullable', 'integer'],
            'status' => ['nullable', 'in:active,inactive'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        return LabourerResource::collection(
            $this->service->paginate($filters)
        );
    }

    public function show(int $id)
    {
        return new LabourerResource(
            $this->service->find($id)
        );
    }

    public function store(StoreLabourerRequest $request)
    {
        $data = LabourerData::fromRequest($request);

        $labourer = $this->service->create($data);

        return (new LabourerResource($labourer))
            ->response()
            ->setStatusCode(201);
    }

    public function update(
        UpdateLabourerRequest $request,
        int $id
    ) {
        $labourer = $this->service->find($id);

        $data = LabourerData::fromRequest($request);

        $labourer = $this->service->update(
            $labourer,
            $data
        );

        return new LabourerResource($labourer);
    }

    public function destroy(int $id): JsonResponse
    {
        $labourer = $this->service->find($id);

        $this->service->delete($labourer);

        return response()->json([
            'message' => 'Labourer deleted successfully.',
        ]);
    }

    public function restore(int $id)
    {
        $labourer = $this->service->find($id);

        $labourer = $this->service->restore($labourer);

        return new LabourerResource($labourer);
    }
}
