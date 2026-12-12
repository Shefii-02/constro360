<?php

declare(strict_types=1);

namespace App\Modules\Company\Platform\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Platform\Http\Resources\AuditLogResource;
use App\Modules\Company\Platform\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class AuditLogController extends Controller
{
    public function __construct(private readonly AuditLogService $service) {}

    public function forEntity(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate([
            'entity_type' => ['required', 'string'],
            'entity_id' => ['required', 'integer'],
        ]);

        return AuditLogResource::collection(
            $this->service->forEntity($data['entity_type'], (int) $data['entity_id'])
        );
    }

    public function forUser(int $userId): AnonymousResourceCollection
    {
        return AuditLogResource::collection($this->service->forUser($userId));
    }
}
