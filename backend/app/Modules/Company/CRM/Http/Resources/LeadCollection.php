<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

final class LeadCollection extends ResourceCollection
{
    public $collects = LeadResource::class;

    public function toArray(Request $request): array
    {
        // Laravel appends `meta` and `links` for paginated collections itself;
        // adding our own meta here made it merge into duplicated arrays.
        return ['data' => $this->collection];
    }
}
