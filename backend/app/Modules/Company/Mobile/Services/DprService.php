<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Services;

use App\Models\User;
use App\Modules\Company\Mobile\DTOs\DprDTO;
use App\Modules\Company\Mobile\Models\DailyProgressReport;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class DprService
{
    public function submit(DprDTO $dto, User $actor): DailyProgressReport
    {
        $existing = DailyProgressReport::query()
            ->where('project_id', $dto->projectId)
            ->where('report_date', $dto->reportDate)
            ->where('submitted_by', $actor->id)
            ->first();

        if ($existing) {
            throw ValidationException::withMessages([
                'report_date' => 'A DPR has already been submitted for this project and date.',
            ]);
        }

        return DB::transaction(function () use ($dto, $actor) {
            $dpr = DailyProgressReport::query()->create([
                ...$dto->toArray(),
                'submitted_by' => $actor->id,
                'status' => 'submitted',
                'submitted_at' => now(),
            ]);

            foreach ($dto->materials as $m) {
                $dpr->materials()->create([
                    'material_id' => $m['material_id'] ?? null,
                    'name' => $m['name'],
                    'quantity' => $m['quantity'],
                    'unit' => $m['unit'] ?? null,
                ]);
            }
            foreach ($dto->hindrances as $h) {
                $dpr->hindrances()->create([
                    'type' => $h['type'],
                    'description' => $h['description'],
                    'hours_lost' => $h['hours_lost'] ?? 0,
                ]);
            }

            return $dpr->load(['materials', 'hindrances', 'media']);
        });
    }
}
