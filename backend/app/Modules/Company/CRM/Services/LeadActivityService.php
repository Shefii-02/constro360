<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Services;

use App\Models\User;
use App\Modules\Company\CRM\Models\Lead;
use App\Modules\Company\CRM\Models\LeadActivity;
use App\Modules\Company\Shared\Services\FeatureAccessService;
use Illuminate\Validation\ValidationException;

final class LeadActivityService
{
    /** Which feature must be ON for each activity "type" to be logged. */
    private const TYPE_FEATURE_MAP = [
        'call' => 'CRM.CALL_LOGGING',
        'meeting' => 'CRM.MEETING_MGMT',
        'followup' => 'CRM.FOLLOWUP_SCHEDULING',
        'reminder' => 'CRM.REMINDER_NOTIFICATIONS',
        'email' => 'CRM.COMMUNICATION_HISTORY',
    ];

    public function __construct(private readonly FeatureAccessService $access) {}

    public function log(Lead $lead, array $data, User $actor): LeadActivity
    {
        $type = $data['type'];
        $requiredFeature = self::TYPE_FEATURE_MAP[$type] ?? null;

        if ($requiredFeature && ! $this->access->isFeatureEnabled($requiredFeature)) {
            throw ValidationException::withMessages([
                'type' => "The '{$type}' activity type is not enabled for this account.",
            ]);
        }

        if ($type === 'reminder' && strtotime($data['scheduled_at']) <= time()) {
            throw ValidationException::withMessages([
                'scheduled_at' => 'A reminder must be scheduled in the future.',
            ]);
        }

        // Meeting-only fields are dropped when the type isn't 'meeting',
        // even if the client sent them.
        if ($type !== 'meeting') {
            unset($data['location'], $data['attendees']);
        }
        if ($type !== 'call') {
            unset($data['outcome']);
        }

        return $lead->activities()->create([
            ...$data,
            'created_by' => $actor->id,
            'created_at' => now(),
        ]);
    }
}
