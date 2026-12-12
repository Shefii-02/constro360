<?php

declare(strict_types=1);

namespace App\Modules\Company\Analytics\Services;

use App\Modules\Company\Analytics\Models\AnalyticsSnapshot;

final class SnapshotService
{
    public function save(?int $projectId, string $metricType, string $period, array $value): AnalyticsSnapshot
    {
        return AnalyticsSnapshot::query()->create([
            'project_id' => $projectId,
            'metric_type' => $metricType,
            'period' => $period,
            'value' => $value,
            'generated_at' => now(),
        ]);
    }

    public function latestFor(int $projectId, string $metricType): ?AnalyticsSnapshot
    {
        return AnalyticsSnapshot::query()
            ->where('project_id', $projectId)
            ->where('metric_type', $metricType)
            ->latest('generated_at')
            ->first();
    }
}
