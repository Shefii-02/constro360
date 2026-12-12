<?php

declare(strict_types=1);

namespace App\Modules\Company\ExecutiveBI\Services;

use App\Modules\Company\ExecutiveBI\Models\AiAlert;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

/**
 * CRUD/lifecycle for alerts only — this service does NOT generate
 * predictions itself. Real "AI Dashboard" content (predictive delay
 * risk, cost-overrun likelihood) would be produced by a separate
 * scheduled job or ML service that calls create() here with its
 * findings; that generation logic is out of scope for this reference
 * build and intentionally not faked with hardcoded "AI" output.
 */
final class AiAlertService
{
    public function list(array $filters): LengthAwarePaginator
    {
        return AiAlert::query()
            ->when($filters['project_id'] ?? null, fn ($q, $id) => $q->where('project_id', $id))
            ->when($filters['severity'] ?? null, fn ($q, $severity) => $q->where('severity', $severity))
            ->when(! ($filters['include_resolved'] ?? false), fn ($q) => $q->where('resolved', false))
            ->latest('generated_at')
            ->paginate($filters['per_page'] ?? 20);
    }

    public function create(array $data): AiAlert
    {
        return AiAlert::query()->create([
            ...$data,
            'generated_at' => now(),
            'resolved' => false,
        ]);
    }

    public function resolve(AiAlert $alert): AiAlert
    {
        $alert->update(['resolved' => true]);

        return $alert->fresh();
    }
}
