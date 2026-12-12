<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Services;

use App\Models\User;
use App\Modules\Company\CRM\DTOs\LeadDTO;
use App\Modules\Company\CRM\Models\Lead;
use App\Modules\Company\CRM\Repositories\Contracts\LeadRepositoryInterface;
use App\Modules\Company\Shared\Services\FeatureAccessService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Validation\ValidationException;

final class LeadService
{
    public function __construct(
        private readonly LeadRepositoryInterface $leads,
        private readonly FeatureAccessService $access,
    ) {}

    public function list(array $filters): LengthAwarePaginator
    {
        return $this->leads->paginate($filters, max(1, min(100, (int) ($filters['per_page'] ?? 20))));
    }

    public function find(int $id): Lead
    {
        return $this->leads->findOrFail($id);
    }

    public function create(LeadDTO $dto, User $actor): Lead
    {
        $data = $dto->toArray();
        $data['created_at'] = now();

        // Feature gate: if Lead Source Tracking is off company-wide,
        // silently drop it rather than trust whatever the client sent.
        if (! $this->access->isFeatureEnabled('CRM.LEAD_SOURCE_TRACKING')) {
            unset($data['source_id']);
        }
        if (! $this->access->isFeatureEnabled('CRM.CAMPAIGN_TRACKING')) {
            unset($data['campaign_id']);
        }

        // Self-assign only, unless the actor can assign to others.
        if (! $this->access->userHasPermission($actor, 'CRM.LEAD_CREATION.assign_others')) {
            $data['assigned_to'] = $actor->id;
            unset($data['assigned_employee_id']);
        }

        $data['lead_code'] = $this->leads->nextLeadCode();
        $data['created_by'] = $actor->id;
        $data['status'] = 'new';

        return $this->leads->create($data);
    }

    public function updateStatus(Lead $lead, string $newStatus, User $actor, ?string $lostReason = null): Lead
    {
        $allowed = Lead::STATUS_FLOW[$lead->status] ?? [];

        if (! in_array($newStatus, $allowed, true)) {
            throw ValidationException::withMessages([
                'status' => "Cannot move a lead from '{$lead->status}' to '{$newStatus}'.",
            ]);
        }

        $data = ['status' => $newStatus];

        if ($newStatus === 'lost') {
            // Reason is only mandatory when Lost Lead Analysis feature is on.
            if ($this->access->isFeatureEnabled('CRM.LOST_LEAD_ANALYSIS') && ! $lostReason) {
                throw ValidationException::withMessages([
                    'lost_reason' => 'Lost reason is required when Lost Lead Analysis is enabled.',
                ]);
            }
            $data['lost_reason'] = $lostReason;
        }

        return $this->leads->update($lead, $data);
    }

    public function update(Lead $lead, array $data, User $actor): Lead
    {
        if (! $this->access->isFeatureEnabled('CRM.LEAD_SOURCE_TRACKING')) {
            unset($data['source_id']);
        }
        if (! $this->access->isFeatureEnabled('CRM.CAMPAIGN_TRACKING')) {
            unset($data['campaign_id']);
        }
        if (! $this->access->userHasPermission($actor, 'CRM.LEAD_CREATION.assign_others')) {
            unset($data['assigned_to'], $data['assigned_employee_id']);
        }
        // A lead has either a user or an employee (no login) as assignee, never both.
        if (! empty($data['assigned_employee_id'])) {
            $data['assigned_to'] = null;
        } elseif (array_key_exists('assigned_to', $data)) {
            $data['assigned_employee_id'] = null;
        }

        return $this->leads->update($lead, $data);
    }

    public function assign(Lead $lead, ?int $staffId, User $actor, ?int $employeeId = null): Lead
    {
        if (! $this->access->userHasPermission($actor, 'CRM.LEAD_CREATION.assign_others')) {
            $staffId = $actor->id;
            $employeeId = null;
        }

        return $this->leads->update($lead, ['assigned_to' => $staffId, 'assigned_employee_id' => $employeeId]);
    }

    public function delete(Lead $lead): bool
    {
        return $this->leads->delete($lead);
    }
}
