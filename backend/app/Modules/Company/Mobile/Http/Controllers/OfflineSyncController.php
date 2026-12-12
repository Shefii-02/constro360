<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Mobile\Http\Requests\EnqueueSyncRequest;
use App\Modules\Company\Mobile\Models\OfflineSyncQueueItem;
use App\Modules\Company\Mobile\Services\OfflineSyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class OfflineSyncController extends Controller
{
    public function __construct(private readonly OfflineSyncService $service) {}

    public function store(EnqueueSyncRequest $request): JsonResponse
    {
        $item = $this->service->enqueue($request->user(), $request->validated('action_type'), $request->validated('payload'));

        return response()->json($item, 201);
    }

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->service->pendingFor($request->user()));
    }

    public function markResult(Request $request, OfflineSyncQueueItem $offlineSyncQueueItem): JsonResponse
    {
        $data = $request->validate(['success' => ['required', 'boolean']]);

        return response()->json($this->service->markResult($offlineSyncQueueItem, $data['success']));
    }
}
