<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Equipment\Http\Requests\StoreEquipmentAssignmentRequest;
use App\Modules\Company\Equipment\Models\EquipmentAsset;
use App\Modules\Company\Equipment\Models\EquipmentAssignment;
use App\Modules\Company\Equipment\Services\EquipmentAssignmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class EquipmentAssignmentController extends Controller
{
    public function __construct(private readonly EquipmentAssignmentService $service) {}

    public function store(StoreEquipmentAssignmentRequest $request, EquipmentAsset $equipmentAsset): JsonResponse
    {
        $assignment = $this->service->assign(
            $equipmentAsset,
            (int) $request->validated('project_id'),
            $request->validated('assigned_from')
        );

        return response()->json($assignment, 201);
    }

    public function release(Request $request, EquipmentAssignment $equipmentAssignment): JsonResponse
    {
        $data = $request->validate(['release_date' => ['required', 'date']]);

        return response()->json($this->service->release($equipmentAssignment, $data['release_date']));
    }
}
