<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Services;

use App\Models\User;
use App\Modules\Company\Safety\Models\SafetyAudit;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

final class SafetyAuditService
{
    public function __construct(private readonly IncidentService $incidents) {}

    public function list(array $filters): LengthAwarePaginator
    {
        return SafetyAudit::query()
            ->with(['checklist:id,name,category', 'auditor:id,name', 'project:id,name'])
            ->when($filters['project_id'] ?? null, fn ($q, $id) => $q->where('project_id', $id))
            ->when($filters['type'] ?? null, fn ($q, $t) => $q->where('type', $t))
            ->when($filters['status'] ?? null, fn ($q, $s) => $q->where('status', $s))
            ->latest('audit_date')
            ->paginate((int) ($filters['per_page'] ?? 20));
    }

    public function schedule(array $data): SafetyAudit
    {
        return SafetyAudit::query()->create($data + ['status' => 'scheduled']);
    }

    /**
     * Stores item results, scores the audit as % of applicable items passed,
     * and raises an "unsafe_condition" incident for every failed item so a
     * failed check always ends up in the investigation workflow.
     *
     * @param  array<int, array{item:string, result:string, remarks?:string}>  $results
     */
    public function complete(SafetyAudit $audit, array $results, ?string $remarks, User $actor): SafetyAudit
    {
        return DB::transaction(function () use ($audit, $results, $remarks, $actor) {
            $applicable = array_filter($results, fn ($r) => $r['result'] !== 'na');
            $passed = array_filter($applicable, fn ($r) => $r['result'] === 'pass');
            $score = count($applicable) > 0 ? round(count($passed) / count($applicable) * 100, 2) : 100.0;

            $audit->update([
                'results' => array_values($results),
                'score' => $score,
                'status' => 'completed',
                'remarks' => $remarks,
                'auditor_id' => $audit->auditor_id ?? $actor->id,
            ]);

            foreach ($results as $r) {
                if ($r['result'] === 'fail') {
                    $this->incidents->report([
                        'project_id' => $audit->project_id,
                        'type' => 'unsafe_condition',
                        'severity' => 'medium',
                        'occurred_at' => $audit->audit_date->startOfDay(),
                        'description' => "Safety audit #{$audit->id} failed item: {$r['item']}".
                            (! empty($r['remarks']) ? " — {$r['remarks']}" : ''),
                    ], $actor);
                }
            }

            return $audit->fresh(['checklist', 'auditor', 'project']);
        });
    }
}
