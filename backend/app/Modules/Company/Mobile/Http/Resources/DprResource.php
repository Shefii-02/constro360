<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class DprResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'project_id' => $this->project_id,
            'report_date' => $this->report_date?->toDateString(),
            'weather' => $this->weather,
            'temperature_c' => $this->temperature_c,
            'labour_count' => $this->labour_count,
            'progress_summary' => $this->progress_summary,
            'issues_summary' => $this->issues_summary,
            'next_day_plan' => $this->next_day_plan,
            'status' => $this->status,
            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'submitted_by' => $this->whenLoaded('submittedBy', fn () => $this->submittedBy ? ['id' => $this->submittedBy->id, 'name' => $this->submittedBy->name] : null),
            'materials' => $this->whenLoaded('materials'),
            'hindrances' => $this->whenLoaded('hindrances'),
            'materials_count' => $this->whenCounted('materials'),
            'hindrances_count' => $this->whenCounted('hindrances'),
            'media_count' => $this->whenCounted('media'),
            'media' => $this->whenLoaded('media', fn () => $this->media->map(fn ($m) => [
                'id' => $m->id,
                'type' => $m->type,
                'caption' => $m->caption,
                'latitude' => $m->latitude,
                'longitude' => $m->longitude,
                'accuracy_m' => $m->accuracy_m,
                'captured_at' => $m->captured_at?->toIso8601String(),
                'url' => $m->file_path ? "/api/company/mobile/site-media/{$m->id}/file" : $m->file_url,
            ])->values()),
            'hours_lost' => $this->whenLoaded('hindrances', fn () => round((float) $this->hindrances->sum('hours_lost'), 1)),
        ];
    }
}
