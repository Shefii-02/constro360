<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Services;

use App\Models\User;
use App\Modules\Company\Procurement\DTOs\MaterialRequestDTO;
use App\Modules\Company\Procurement\Models\MaterialRequest;

final class MaterialRequestService
{
    public function create(MaterialRequestDTO $dto, User $actor): MaterialRequest
    {
        return MaterialRequest::query()->create([
            ...$dto->toArray(),
            'requested_by' => $actor->id,
        ]);
    }

    public function updateStatus(MaterialRequest $request, string $status): MaterialRequest
    {
        $request->update(['status' => $status]);

        return $request->fresh();
    }
}
