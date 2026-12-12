<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Mobile\Http\Requests\RegisterDeviceRequest;
use App\Modules\Company\Mobile\Services\DeviceTokenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class DeviceTokenController extends Controller
{
    public function __construct(private readonly DeviceTokenService $service) {}

    public function store(RegisterDeviceRequest $request): JsonResponse
    {
        $token = $this->service->register($request->user(), $request->validated('fcm_token'), $request->validated('platform'));

        return response()->json($token, 201);
    }

    public function destroy(Request $request): JsonResponse
    {
        $data = $request->validate(['fcm_token' => ['required', 'string']]);
        $this->service->unregister($request->user(), $data['fcm_token']);

        return response()->json(null, 204);
    }
}
