<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Labour\DTOs\AttendanceDTO;
use App\Modules\Company\Labour\Http\Requests\StoreAttendanceRequest;
use App\Modules\Company\Labour\Services\AttendanceService;
use Illuminate\Http\JsonResponse;

final class AttendanceController extends Controller
{
    public function __construct(private readonly AttendanceService $service) {}

    public function store(StoreAttendanceRequest $request): JsonResponse
    {
        $marked = $this->service->markBulk(AttendanceDTO::fromArray($request->validated()), $request->user());

        return response()->json(['marked_count' => $marked->count()], 201);
    }
}
