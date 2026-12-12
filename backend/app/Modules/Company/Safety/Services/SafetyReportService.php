<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Services;

use App\Modules\Company\Safety\Models\PpeCheck;
use App\Modules\Company\Safety\Models\SafetyAudit;
use App\Modules\Company\Safety\Models\SafetyCertification;
use App\Modules\Company\Safety\Models\SafetyIncident;
use App\Modules\Company\Safety\Models\SafetyTraining;
use Carbon\CarbonImmutable;

final class SafetyReportService
{
    /**
     * Regulatory-style compliance summary for a period (defaults to last 30 days).
     */
    public function compliance(?int $projectId, ?string $from, ?string $to): array
    {
        $to = $to ? CarbonImmutable::parse($to)->endOfDay() : CarbonImmutable::now()->endOfDay();
        $from = $from ? CarbonImmutable::parse($from)->startOfDay() : $to->subDays(30)->startOfDay();
        $scope = fn ($q) => $projectId ? $q->where('project_id', $projectId) : $q;

        $audits = SafetyAudit::query()->tap($scope)->where('status', 'completed')
            ->whereBetween('audit_date', [$from, $to]);
        $ppe = PpeCheck::query()->tap($scope)->whereBetween('check_date', [$from, $to]);
        $incidents = SafetyIncident::query()->tap($scope)->whereBetween('occurred_at', [$from, $to]);

        $checked = (int) (clone $ppe)->sum('workers_checked');
        $compliant = (int) (clone $ppe)->sum('workers_compliant');

        $lastLti = SafetyIncident::query()->tap($scope)->where('lost_time', true)->max('occurred_at');

        return [
            'period' => ['from' => $from->toDateString(), 'to' => $to->toDateString()],
            'audits' => [
                'completed' => (clone $audits)->count(),
                'average_score' => round((float) (clone $audits)->avg('score'), 2),
            ],
            'ppe' => [
                'checks' => (clone $ppe)->count(),
                'workers_checked' => $checked,
                'compliance_percent' => $checked > 0 ? round($compliant / $checked * 100, 2) : null,
            ],
            'incidents' => [
                'total' => (clone $incidents)->count(),
                'by_type' => (clone $incidents)->selectRaw('type, count(*) as total')->groupBy('type')->pluck('total', 'type'),
                'by_severity' => (clone $incidents)->selectRaw('severity, count(*) as total')->groupBy('severity')->pluck('total', 'severity'),
                'open' => SafetyIncident::query()->tap($scope)->where('status', '!=', 'closed')->count(),
                'injuries' => (int) (clone $incidents)->sum('injured_count'),
                'lost_time_injuries' => (clone $incidents)->where('lost_time', true)->count(),
            ],
            'days_without_lti' => $lastLti ? (int) CarbonImmutable::parse($lastLti)->diffInDays(now()) : null,
            'training' => [
                'sessions' => SafetyTraining::query()->tap($scope)->whereBetween('training_date', [$from, $to])->count(),
                'man_hours' => round((float) SafetyTraining::query()->tap($scope)
                    ->whereBetween('training_date', [$from, $to])->get()
                    ->sum(fn ($t) => $t->duration_hours * count($t->attendees ?? [])), 2),
            ],
            'certifications' => [
                'expired' => SafetyCertification::query()->whereDate('expiry_date', '<', now())->count(),
                'expiring_30_days' => SafetyCertification::query()
                    ->whereBetween('expiry_date', [now()->toDateString(), now()->addDays(30)->toDateString()])->count(),
            ],
        ];
    }
}
