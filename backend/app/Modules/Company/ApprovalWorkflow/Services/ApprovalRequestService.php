<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Services;

use App\Models\User;
use App\Modules\Company\ApprovalWorkflow\DTOs\ApprovalActionDTO;
use App\Modules\Company\ApprovalWorkflow\Models\ApprovalRequest;
use App\Modules\Company\ApprovalWorkflow\Models\ApprovalWorkflow;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The runtime side: any module can submit an entity for approval against
 * a workflow ("PO #123 needs approval") and this service walks it through
 * the workflow's levels one at a time, checking the actor holds the role
 * required for whichever level the request currently sits at.
 *
 * This is a REFERENCE implementation of the generic engine promised
 * earlier — modules like Procurement and Finance currently still have
 * their own hand-rolled single-step approve()/reject() methods. Wiring
 * them to call through here instead is a follow-up refactor, not done in
 * this pass, so as not to silently change behavior other code depends on.
 */
final class ApprovalRequestService
{
    public function submit(ApprovalWorkflow $workflow, string $referenceType, int $referenceId, User $actor): ApprovalRequest
    {
        return ApprovalRequest::query()->create([
            'workflow_id' => $workflow->id,
            'reference_type' => $referenceType,
            'reference_id' => $referenceId,
            'current_level' => 1,
            'status' => 'pending',
            'created_by' => $actor->id,
            'created_at' => now(),
        ]);
    }

    public function act(ApprovalRequest $request, User $actor, ApprovalActionDTO $dto): ApprovalRequest
    {
        if ($request->status !== 'pending') {
            throw ValidationException::withMessages(['status' => 'This request has already been finalized.']);
        }

        $level = $request->currentLevelDefinition();
        if (! $level) {
            throw ValidationException::withMessages(['level' => 'This request has no matching workflow level configured.']);
        }

        $actorHasRole = $actor->roles()->where('roles.id', $level->approver_role_id)->exists();
        if (! $actorHasRole) {
            throw ValidationException::withMessages(['actor' => 'You do not hold the role required to act on this approval level.']);
        }

        return DB::transaction(function () use ($request, $actor, $dto, $level) {
            $request->actions()->create([
                'level_id' => $level->id,
                'actor_id' => $actor->id,
                'action' => $dto->action,
                'acted_at' => now(),
                'remarks' => $dto->remarks,
                'channel' => $dto->channel,
            ]);

            if ($dto->action === 'rejected') {
                $request->update(['status' => 'rejected']);

                return $request->fresh('actions');
            }

            if ($dto->action === 'escalated') {
                $request->update(['status' => 'escalated']);

                return $request->fresh('actions');
            }

            // approved: advance to next level, or finalize if this was the last one
            $isFinalLevel = $request->current_level >= $request->workflow->levels_count;
            $request->update([
                'status' => $isFinalLevel ? 'approved' : 'pending',
                'current_level' => $isFinalLevel ? $request->current_level : $request->current_level + 1,
            ]);

            return $request->fresh('actions');
        });
    }
}
