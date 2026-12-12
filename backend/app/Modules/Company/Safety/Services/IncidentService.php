<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Services;

use App\Models\User;
use App\Modules\Company\Safety\Models\SafetyIncident;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Validation\ValidationException;

/**
 * Incident lifecycle: reported -> investigating -> action_pending -> closed.
 */
final class IncidentService
{
    public function list(array $filters): LengthAwarePaginator
    {
        return SafetyIncident::query()
            ->with(['project:id,name', 'reporter:id,name', 'investigator:id,name'])
            ->when($filters['project_id'] ?? null, fn ($q, $id) => $q->where('project_id', $id))
            ->when($filters['type'] ?? null, fn ($q, $t) => $q->where('type', $t))
            ->when($filters['severity'] ?? null, fn ($q, $s) => $q->where('severity', $s))
            ->when($filters['status'] ?? null, fn ($q, $s) => $q->where('status', $s))
            ->latest('occurred_at')
            ->paginate((int) ($filters['per_page'] ?? 20));
    }

    public function report(array $data, User $reporter): SafetyIncident
    {
        $year = now()->year;
        $seq = SafetyIncident::withTrashed()->whereYear('created_at', $year)->count() + 1;

        return SafetyIncident::query()->create($data + [
            'incident_no' => sprintf('INC-%d-%04d', $year, $seq),
            'reported_by' => $reporter->id,
            'status' => 'reported',
        ]);
    }

    public function startInvestigation(SafetyIncident $incident, int $investigatorId): SafetyIncident
    {
        $this->assertStatus($incident, ['reported']);
        $incident->update(['status' => 'investigating', 'investigator_id' => $investigatorId]);

        return $incident->fresh(['investigator']);
    }

    public function recordFindings(SafetyIncident $incident, array $data): SafetyIncident
    {
        $this->assertStatus($incident, ['investigating', 'action_pending']);
        $incident->update($data + ['status' => 'action_pending']);

        return $incident->fresh();
    }

    public function close(SafetyIncident $incident): SafetyIncident
    {
        $this->assertStatus($incident, ['action_pending']);
        if (! $incident->root_cause || ! $incident->corrective_action) {
            throw ValidationException::withMessages([
                'status' => 'Record the root cause and corrective action before closing.',
            ]);
        }
        $incident->update(['status' => 'closed', 'closed_at' => now()]);

        return $incident->fresh();
    }

    private function assertStatus(SafetyIncident $incident, array $allowed): void
    {
        if (! in_array($incident->status, $allowed, true)) {
            throw ValidationException::withMessages([
                'status' => "Incident is '{$incident->status}'; expected one of: ".implode(', ', $allowed).'.',
            ]);
        }
    }
}
