<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Services;

use App\Models\User;
use App\Modules\Company\Mobile\Models\SiteMedia;

final class SiteMediaService
{
    public function attach(int $projectId, string $relatedType, int $relatedId, string $fileUrl, string $type, User $actor): SiteMedia
    {
        return SiteMedia::query()->create([
            'project_id' => $projectId,
            'related_type' => $relatedType,
            'related_id' => $relatedId,
            'file_url' => $fileUrl,
            'type' => $type,
            'uploaded_by' => $actor->id,
            'uploaded_at' => now(),
        ]);
    }
}
