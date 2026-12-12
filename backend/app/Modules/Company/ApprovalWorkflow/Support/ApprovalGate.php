<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Support;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The seam between business modules and the approval engine.
 *
 *  - submitIfConfigured(): called when a record is created/submitted. If an
 *    active workflow matches (type, amount, project, department) the record
 *    enters the approval engine; if none matches, nothing happens and the
 *    module's own single-step approve endpoint keeps working as before.
 *  - guard(): called by those direct approve/reject endpoints so a record
 *    that is inside a workflow can only be decided from the approvals inbox
 *    (no skipping levels by calling the old endpoint).
 *  - summaries(): approval progress for list screens.
 */
final class ApprovalGate
{
    public function __construct(private readonly ApprovalEngine $engine) {}

    public function submitIfConfigured(User $user, string $type, int $id, ?string $reason = null): ?int
    {
        $entity = $this->engine->entity($type, $id);
        if (! $entity) {
            return null;
        }
        $dept = DB::table('employees')->where('user_id', $user->id)->value('department_id');
        $workflow = $this->engine->resolveWorkflow($type, $entity['amount'], $entity['project_id'] ? (int) $entity['project_id'] : null, $dept ? (int) $dept : null);
        if (! $workflow || $this->open($type, $id)) {
            return null;
        }

        return $this->engine->submit($user, $type, $id, (int) $workflow->id, $reason);
    }

    public function open(string $type, int $id): ?object
    {
        return DB::table('approval_requests')->whereNull('deleted_at')
            ->where('reference_type', $type)->where('reference_id', $id)
            ->whereIn('status', ['pending', 'escalated'])->first();
    }

    public function guard(string $type, int $id): void
    {
        if ($req = $this->open($type, $id)) {
            throw ValidationException::withMessages([
                'approval' => "This record is in an approval workflow (request #{$req->id}, level {$req->current_level}). Decide it from the Approvals inbox.",
            ]);
        }
    }

    /** Withdraws the open approval request when the source record is cancelled by its own module. */
    public function withdraw(string $type, int $id, User $user, string $why): void
    {
        if ($req = $this->open($type, $id)) {
            DB::table('approval_requests')->where('id', $req->id)->update(['status' => 'cancelled', 'completed_at' => now(), 'updated_at' => now()]);
            DB::table('approval_actions')->insert([
                'approval_request_id' => $req->id, 'level_id' => null, 'actor_id' => $user->id, 'action' => 'cancelled',
                'acted_at' => now(), 'remarks' => $why, 'channel' => 'app', 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    /**
     * Latest approval request per record, for list screens.
     *
     * @param  array<int,int>  $ids
     * @return array<int, array{request_id:int,status:string,current_level:int,levels:int,level_name:?string,due_at:?string}>
     */
    public function summaries(string $type, array $ids): array
    {
        if (! $ids) {
            return [];
        }
        $rows = DB::table('approval_requests as r')
            ->leftJoin('approval_levels as l', fn ($j) => $j->on('l.workflow_id', '=', 'r.workflow_id')->on('l.sequence', '=', 'r.current_level'))
            ->whereNull('r.deleted_at')->where('r.reference_type', $type)->whereIn('r.reference_id', $ids)
            ->orderBy('r.id')
            ->get(['r.id', 'r.reference_id', 'r.status', 'r.current_level', 'r.workflow_id', 'r.due_at', 'l.name as level_name']);
        $levelCounts = DB::table('approval_levels')->whereNull('deleted_at')->whereIn('workflow_id', $rows->pluck('workflow_id')->unique())
            ->groupBy('workflow_id')->selectRaw('workflow_id, COUNT(*) as n')->pluck('n', 'workflow_id');

        $out = [];
        foreach ($rows as $r) { // later rows overwrite earlier ones: the latest request wins
            $out[(int) $r->reference_id] = [
                'request_id' => (int) $r->id,
                'status' => $r->status,
                'current_level' => (int) $r->current_level,
                'levels' => (int) ($levelCounts[$r->workflow_id] ?? 1),
                'level_name' => $r->level_name,
                'due_at' => $r->due_at,
            ];
        }

        return $out;
    }
}
