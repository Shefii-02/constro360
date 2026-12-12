<?php

declare(strict_types=1);

namespace App\Modules\Company\Platform\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class IntegrationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        // Deliberately excludes `config` — see IntegrationService docblock.
        return [
            'id' => $this->id,
            'type' => $this->type,
            'status' => $this->status,
            'connected_at' => $this->connected_at?->toIso8601String(),
        ];
    }
}
