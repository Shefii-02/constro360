<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Support;

use App\Models\User;
use App\Modules\Company\Contractor\Models\RunningBill;
use App\Modules\Company\Contractor\Services\RunningBillService;
use App\Modules\Company\Finance\Models\Expense;
use App\Modules\Company\Finance\Services\ExpenseService;
use App\Modules\Company\HR\Support\Hr;
use App\Modules\Company\Procurement\Models\PurchaseOrder;
use App\Modules\Company\Procurement\Models\PurchaseRequisition;
use App\Modules\Company\Procurement\Services\PurchaseOrderService;
use App\Modules\Company\Procurement\Services\RequisitionService;
use App\Modules\Company\Warehouse\Models\WarehouseTransfer;
use App\Modules\Company\Warehouse\Services\TransferService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

/**
 * The approval engine: picks a workflow (by type / amount / project / department), walks a request through its
 * levels, resolves who may act (role, named user, or the requester's manager — plus delegates), enforces SLA with
 * reminders and escalation, writes the final decision back to the source record and notifies everyone involved.
 */
final class ApprovalEngine
{
    public const TYPES = [
        'po' => 'Purchase order', 'expense' => 'Expense', 'pr' => 'Purchase requisition', 'material_request' => 'Material request',
        'running_bill' => 'Contractor bill', 'proposal' => 'Proposal', 'boq' => 'BOQ', 'warehouse_transfer' => 'Stock transfer',
    ];

    /* ================================================================ source entities */

    /** Summary of the record being approved: title, amount, project, detail lines, deep link. */
    public function entity(string $type, int $id): ?array
    {
        switch ($type) {
            case 'expense':
                $e = DB::table('expenses')->whereNull('deleted_at')->find($id);

                return $e ? ['title' => 'Expense #'.$e->id.' — '.str_replace('_', ' ', (string) $e->category), 'amount' => (float) $e->amount, 'project_id' => $e->project_id, 'link' => '/finance',
                    'lines' => [['Category', str_replace('_', ' ', (string) $e->category)], ['Vendor', $e->vendor_name], ['Bill no.', $e->bill_no], ['Date', substr((string) $e->expense_date, 0, 10)], ['Note', $e->description], ['Status', $e->status]]] : null;
            case 'po':
                $p = DB::table('purchase_orders as p')->whereNull('p.deleted_at')->join('vendors as v', 'v.id', '=', 'p.vendor_id')->leftJoin('purchase_requisitions as r', 'r.id', '=', 'p.requisition_id')->where('p.id', $id)->first(['p.*', 'v.name as vendor', 'r.project_id']);

                return $p ? ['title' => 'PO '.$p->po_number.' — '.$p->vendor, 'amount' => (float) $p->total_amount, 'project_id' => $p->project_id, 'link' => '/procurement',
                    'lines' => [['Vendor', $p->vendor], ['Items', (string) DB::table('po_items')->where('po_id', $id)->whereNull('deleted_at')->count()], ['Status', $p->status]]] : null;
            case 'pr':
                $r = DB::table('purchase_requisitions as r')->whereNull('r.deleted_at')->leftJoin('material_requests as m', 'm.id', '=', 'r.material_request_id')->leftJoin('material_master as mm', 'mm.id', '=', 'm.material_id')->where('r.id', $id)->first(['r.*', 'mm.name as material', 'm.quantity', 'mm.unit']);

                return $r ? ['title' => 'Requisition PR-'.$r->id.($r->material ? ' — '.$r->material : ''), 'amount' => null, 'project_id' => $r->project_id, 'link' => '/procurement',
                    'lines' => [['Material', $r->material], ['Quantity', $r->quantity ? (float) $r->quantity.' '.$r->unit : null], ['Status', $r->status]]] : null;
            case 'material_request':
                $m = DB::table('material_requests as m')->whereNull('m.deleted_at')->join('material_master as mm', 'mm.id', '=', 'm.material_id')->where('m.id', $id)->first(['m.*', 'mm.name as material', 'mm.unit']);

                return $m ? ['title' => 'Material request MR-'.$m->id.' — '.$m->material, 'amount' => null, 'project_id' => $m->project_id, 'link' => '/procurement',
                    'lines' => [['Material', $m->material], ['Quantity', (float) $m->quantity.' '.$m->unit], ['Needed by', $m->required_by_date ? substr((string) $m->required_by_date, 0, 10) : null], ['Status', $m->status]]] : null;
            case 'running_bill':
                $b = DB::table('running_bills as b')->whereNull('b.deleted_at')->join('work_orders as w', 'w.id', '=', 'b.work_order_id')->join('contractors as c', 'c.id', '=', 'w.contractor_id')->where('b.id', $id)->first(['b.*', 'w.project_id', 'w.value as wo_value', 'c.name as contractor']);

                return $b ? ['title' => 'Bill '.$b->bill_number.' — '.$b->contractor, 'amount' => (float) $b->amount_claimed, 'project_id' => $b->project_id, 'link' => '/contractors',
                    'lines' => [['Contractor', $b->contractor], ['Period', $b->period], ['Work order value', '₹'.number_format((float) $b->wo_value)], ['Status', $b->status]]] : null;
            case 'warehouse_transfer':
                $t = DB::table('warehouse_transfers as t')->join('warehouses as f', 'f.id', '=', 't.from_warehouse_id')->join('warehouses as w', 'w.id', '=', 't.to_warehouse_id')
                    ->where('t.id', $id)->first(['t.*', 'f.code as from_code', 'f.name as from_name', 'w.code as to_code', 'w.name as to_name', 'w.project_id']);
                if (! $t) { return null; }
                // Value at the source's current weighted-average cost, so amount-based routing works for transfers too.
                $value = (float) DB::table('warehouse_transfer_items as i')
                    ->leftJoin(DB::raw('(SELECT material_id, SUM(quantity * avg_unit_cost) / NULLIF(SUM(quantity), 0) AS cost FROM warehouse_stock WHERE warehouse_id = '.(int) $t->from_warehouse_id.' GROUP BY material_id) s'), 's.material_id', '=', 'i.material_id')
                    ->where('i.warehouse_transfer_id', $id)->sum(DB::raw('i.quantity * COALESCE(s.cost, 0)'));
                $items = DB::table('warehouse_transfer_items as i')->join('material_master as m', 'm.id', '=', 'i.material_id')->where('i.warehouse_transfer_id', $id)
                    ->get(['m.name', 'm.unit', 'i.quantity'])->map(fn ($i) => $i->name.' × '.(float) $i->quantity.' '.$i->unit)->implode(', ');

                return ['title' => 'Transfer '.$t->transfer_no.' — '.$t->from_code.' → '.$t->to_code, 'amount' => round($value, 2), 'project_id' => $t->project_id, 'link' => '/warehouses',
                    'lines' => [['From', $t->from_code.' — '.$t->from_name], ['To', $t->to_code.' — '.$t->to_name], ['Items', $items], ['Needed by', $t->needed_by], ['Status', $t->status]]];
            case 'boq':
                $b = DB::table('boqs')->whereNull('deleted_at')->find($id);
                if (! $b) { return null; }
                $total = (float) DB::table('boq_items')->where('boq_id', $id)->whereNull('deleted_at')->sum('amount');
                $lines = DB::table('boq_items')->where('boq_id', $id)->whereNull('deleted_at')->count();

                return ['title' => 'BOQ '.$b->boq_code.($b->title ? ' — '.$b->title : '').' v'.$b->version, 'amount' => $total, 'project_id' => $b->project_id, 'link' => '/boqs/'.$id,
                    'lines' => [['BOQ', $b->boq_code], ['Version', (string) $b->version], ['Lines', (string) $lines], ['Total', '₹'.number_format($total)], ['Status', $b->status]]];
            case 'proposal':
                $p = DB::table('proposals')->whereNull('deleted_at')->find($id);

                return $p ? ['title' => 'Proposal '.$p->proposal_code.' v'.$p->version, 'amount' => null, 'project_id' => null, 'link' => "/leads/{$p->lead_id}/proposals",
                    'lines' => [['Proposal', $p->proposal_code], ['Version', (string) $p->version], ['Status', $p->status]]] : null;
        }

        return null;
    }

    /** Records of a type that can be sent for approval and aren't already in an open request. */
    public function candidates(string $type): array
    {
        $open = DB::table('approval_requests')->where('reference_type', $type)->whereIn('status', ['pending', 'escalated'])->whereNull('deleted_at')->pluck('reference_id')->all();
        $ids = match ($type) {
            'expense' => DB::table('expenses')->whereNull('deleted_at')->where('status', 'pending')->orderByDesc('id')->limit(60)->pluck('id'),
            'po' => DB::table('purchase_orders')->whereNull('deleted_at')->where('status', 'draft')->orderByDesc('id')->limit(60)->pluck('id'),
            'pr' => DB::table('purchase_requisitions')->whereNull('deleted_at')->whereIn('status', ['draft', 'pending_approval'])->orderByDesc('id')->limit(60)->pluck('id'),
            'material_request' => DB::table('material_requests')->whereNull('deleted_at')->where('status', 'pending')->orderByDesc('id')->limit(60)->pluck('id'),
            'running_bill' => DB::table('running_bills')->whereNull('deleted_at')->where('status', 'submitted')->orderByDesc('id')->limit(60)->pluck('id'),
            'proposal' => DB::table('proposals')->whereNull('deleted_at')->whereIn('status', ['draft', 'sent'])->orderByDesc('id')->limit(60)->pluck('id'),
            'boq' => DB::table('boqs')->whereNull('deleted_at')->where('status', 'draft')->orderByDesc('id')->limit(60)->pluck('id'),
            default => collect(),
        };
        $names = DB::table('projects')->pluck('name', 'id');
        $out = [];
        foreach ($ids as $id) {
            if (in_array($id, $open, true)) { continue; }
            $e = $this->entity($type, (int) $id);
            if ($e) { $out[] = ['id' => $id, 'title' => $e['title'], 'amount' => $e['amount'], 'project' => $names[$e['project_id']] ?? null]; }
        }

        return $out;
    }

    /* ===================================================================== routing */

    public function resolveWorkflow(string $type, ?float $amount, ?int $projectId, ?int $departmentId): ?object
    {
        $cands = DB::table('approval_workflows')->whereNull('deleted_at')->where('is_active', true)->where('reference_type', $type)->get()->filter(function ($w) use ($amount, $projectId, $departmentId) {
            if ($w->project_id && (int) $w->project_id !== (int) $projectId) { return false; }
            if ($w->department_id && (int) $w->department_id !== (int) $departmentId) { return false; }
            if ($w->min_amount !== null && ($amount === null || $amount < (float) $w->min_amount)) { return false; }
            if ($w->max_amount !== null && ($amount === null || $amount > (float) $w->max_amount)) { return false; }

            return true;
        });

        return $cands->sortByDesc(fn ($w) => [($w->project_id ? 4 : 0) + ($w->department_id ? 2 : 0) + ($w->min_amount !== null || $w->max_amount !== null ? 1 : 0), (int) $w->priority, (int) $w->id])->first();
    }

    public function levels(int $workflowId): Collection
    {
        return DB::table('approval_levels')->whereNull('deleted_at')->where('workflow_id', $workflowId)->orderBy('sequence')->get();
    }

    /* ================================================================ who can act */

    /** @return Collection<int,int> user ids allowed to act on the request's current level (delegates included). */
    public function approvers(object $request, ?object $level = null): Collection
    {
        $level ??= DB::table('approval_levels')->whereNull('deleted_at')->where('workflow_id', $request->workflow_id)->where('sequence', $request->current_level)->first();
        if (! $level) { return collect(); }

        $ids = collect();
        if ($level->approver_type === 'user' && $level->approver_user_id) {
            $ids->push((int) $level->approver_user_id);
        } elseif ($level->approver_type === 'manager') {
            $mgr = DB::table('employees as e')->join('employees as m', 'm.id', '=', 'e.manager_id')->where('e.user_id', $request->created_by)->value('m.user_id');
            $mgr ? $ids->push((int) $mgr) : $ids = $ids->merge($this->usersWithRole((int) $level->escalate_to_role_id));
        } elseif ($level->approver_role_id) {
            $ids = $ids->merge($this->usersWithRole((int) $level->approver_role_id));
        }
        if ($request->escalated_role_id) {
            $ids = $ids->merge($this->usersWithRole((int) $request->escalated_role_id));
        }

        // delegates of anyone who is away today
        $today = now()->toDateString();
        $dele = DB::table('approval_delegations')->where('active', true)->whereIn('user_id', $ids->all())->where('from_date', '<=', $today)->where('to_date', '>=', $today)->pluck('delegate_user_id');
        $ids = $ids->merge($dele)->unique()->values();

        $without = $ids->reject(fn ($id) => (int) $id === (int) $request->created_by)->values(); // no self-approval…
        return $without->isEmpty() ? $ids : $without;                                            // …unless nobody else exists
    }

    public function canAct(User $user, object $request): bool
    {
        if (! in_array($request->status, ['pending', 'escalated'], true)) { return false; }
        if (Hr::roles($user) && in_array('Super Admin', Hr::roles($user), true)) { return true; }

        return $this->approvers($request)->contains($user->id);
    }

    private function usersWithRole(int $roleId): Collection
    {
        return $roleId ? DB::table('user_roles')->where('role_id', $roleId)->pluck('user_id') : collect();
    }

    /* ==================================================================== submit */

    public function submit(User $user, string $type, int $refId, ?int $workflowId, ?string $reason): int
    {
        abort_unless(isset(self::TYPES[$type]), 422, 'Unknown request type.');
        $e = $this->entity($type, $refId) ?? throw ValidationException::withMessages(['reference_id' => 'That record was not found.']);
        if (DB::table('approval_requests')->where('reference_type', $type)->where('reference_id', $refId)->whereIn('status', ['pending', 'escalated'])->whereNull('deleted_at')->exists()) {
            throw ValidationException::withMessages(['reference_id' => 'This record already has an open approval request.']);
        }

        $dept = DB::table('employees')->where('user_id', $user->id)->value('department_id');
        $wf = $workflowId ? DB::table('approval_workflows')->whereNull('deleted_at')->find($workflowId) : $this->resolveWorkflow($type, $e['amount'], $e['project_id'] ? (int) $e['project_id'] : null, $dept ? (int) $dept : null);
        if (! $wf) {
            throw ValidationException::withMessages(['workflow_id' => 'No approval workflow matches this request. Ask an admin to configure one.']);
        }
        $levels = $this->levels((int) $wf->id);
        if ($levels->isEmpty()) {
            throw ValidationException::withMessages(['workflow_id' => 'The selected workflow has no levels.']);
        }

        $id = DB::transaction(function () use ($user, $type, $refId, $e, $wf, $levels, $reason) {
            $id = DB::table('approval_requests')->insertGetId([
                'workflow_id' => $wf->id, 'reference_type' => $type, 'reference_id' => $refId, 'current_level' => 1, 'status' => 'pending', 'created_by' => $user->id,
                'title' => mb_substr($e['title'], 0, 200), 'amount' => $e['amount'], 'project_id' => $e['project_id'], 'reason' => $reason,
                'due_at' => now()->addHours((int) $levels->first()->escalation_hours), 'created_at' => now(), 'updated_at' => now(),
            ]);
            $this->log($id, null, $user->id, 'submitted', $reason);
            if ($type === 'pr') { DB::table('purchase_requisitions')->where('id', $refId)->where('status', 'draft')->update(['status' => 'pending_approval']); }

            return $id;
        });

        $this->notifyApprovers($this->request($id), "Approval needed: {$e['title']}", ($e['amount'] ? '₹'.number_format($e['amount']).' · ' : '').'submitted by '.$user->name);

        return $id;
    }

    /* ====================================================================== act */

    public function act(User $user, int $id, string $action, ?string $remarks, string $channel = 'app'): object
    {
        $req = $this->request($id);
        if (! in_array($req->status, ['pending', 'escalated'], true)) {
            throw ValidationException::withMessages(['status' => 'This request has already been finalized.']);
        }
        if (! $this->canAct($user, $req)) {
            throw ValidationException::withMessages(['actor' => 'You are not an approver for the current level of this request.']);
        }
        // Separation of duties: one person cannot approve two levels of the same request.
        if ($action === 'approved' && DB::table('approval_actions')->where('approval_request_id', $req->id)->where('actor_id', $user->id)->where('action', 'approved')->whereNull('deleted_at')->exists()) {
            throw ValidationException::withMessages(['actor' => 'You already approved an earlier level of this request. Each level needs a different approver.']);
        }
        if ($action === 'rejected' && trim((string) $remarks) === '') {
            throw ValidationException::withMessages(['remarks' => 'Please give a reason when rejecting.']);
        }
        $level = DB::table('approval_levels')->where('workflow_id', $req->workflow_id)->where('sequence', $req->current_level)->first();
        $total = DB::table('approval_levels')->whereNull('deleted_at')->where('workflow_id', $req->workflow_id)->count();

        DB::transaction(function () use ($req, $user, $action, $remarks, $channel, $level, $total) {
            $this->log((int) $req->id, $level->id ?? null, $user->id, $action, $remarks, $channel);

            if ($action === 'rejected') {
                DB::table('approval_requests')->where('id', $req->id)->update(['status' => 'rejected', 'completed_at' => now(), 'updated_at' => now()]);
                $this->finalize($req, false, $user, $remarks);

                return;
            }
            if ((int) $req->current_level >= $total) {
                $this->finalize($req, true, $user, $remarks);   // may throw -> whole transaction rolls back (nothing half-approved)
                DB::table('approval_requests')->where('id', $req->id)->update(['status' => 'approved', 'completed_at' => now(), 'updated_at' => now()]);

                return;
            }
            $next = DB::table('approval_levels')->where('workflow_id', $req->workflow_id)->where('sequence', $req->current_level + 1)->first();
            DB::table('approval_requests')->where('id', $req->id)->update([
                'current_level' => $req->current_level + 1, 'status' => 'pending', 'escalated_role_id' => null, 'last_reminder_at' => null,
                'due_at' => now()->addHours((int) ($next->escalation_hours ?? 24)), 'updated_at' => now(),
            ]);
        });

        $fresh = $this->request($id);
        if ($fresh->status === 'pending') {
            $this->notifyApprovers($fresh, "Approval needed: {$fresh->title}", 'Level '.$fresh->current_level.' — approved by '.$user->name.' at the previous level');
        } else {
            $this->notifyUser((int) $fresh->created_by, ($fresh->status === 'approved' ? '✅ Approved: ' : '❌ Rejected: ').$fresh->title, $remarks ?: ($fresh->status === 'approved' ? 'All approval levels completed.' : ''), (int) $fresh->id, $fresh->status === 'approved' ? 'normal' : 'high');
        }

        return $fresh;
    }

    /** Write the decision to the source record. Runs inside act()'s transaction. */
    private function finalize(object $req, bool $approved, User $actor, ?string $remarks): void
    {
        $id = (int) $req->reference_id;
        switch ($req->reference_type) {
            // Expenses, POs, PRs and transfers go through their own services so their rules still apply
            // (petty-cash deduction, PO approval stamp, PR state check, stock availability on transfers).
            case 'expense':
                $expense = Expense::query()->find($id);
                if ($expense) {
                    $approved ? app(ExpenseService::class)->approve($expense, $actor) : app(ExpenseService::class)->reject($expense, $actor, $remarks);
                }
                break;
            case 'po':
                $po = PurchaseOrder::query()->find($id);
                if ($po) {
                    $approved ? app(PurchaseOrderService::class)->approve($po, $actor) : app(PurchaseOrderService::class)->cancel($po);
                }
                break;
            case 'pr':
                $pr = PurchaseRequisition::query()->find($id);
                if ($pr && $approved) {
                    app(RequisitionService::class)->approve($pr);
                } elseif ($pr) {
                    $pr->update(['status' => 'rejected']);
                }
                break;
            case 'warehouse_transfer':
                $transfer = WarehouseTransfer::query()->find($id);
                if ($transfer) {
                    $approved ? app(TransferService::class)->approve($transfer, $actor) : app(TransferService::class)->reject($transfer, $actor, $remarks);
                }
                break;
            case 'material_request':
                DB::table('material_requests')->where('id', $id)->update(['status' => $approved ? 'approved' : 'rejected', 'updated_at' => now()]);
                break;
            case 'proposal':
                DB::table('proposals')->where('id', $id)->update(['status' => $approved ? 'approved' : 'rejected', 'updated_at' => now()]);
                break;
            case 'boq':
                // Approval decides it; the usual preconditions (lines, project or lead) still apply.
                $boq = \App\Modules\Company\Estimation\Models\Boq::query()->find($id);
                if ($boq && $approved) {
                    app(\App\Modules\Company\Estimation\Services\BoqService::class)->approve($boq, viaWorkflow: true);
                }
                break;
            case 'running_bill':
                $bill = RunningBill::query()->find($id);
                if ($bill && $approved) {
                    app(RunningBillService::class)->approve($bill);      // enforces the work-order value cap; throws ValidationException
                } elseif ($bill) {
                    $bill->update(['status' => 'rejected']);
                }
                break;
        }
    }

    /* ================================================== cancel / comment / remind */

    public function cancel(User $user, int $id, ?string $remarks): void
    {
        $req = $this->request($id);
        abort_unless((int) $req->created_by === $user->id || Hr::isAdmin($user), 403, 'Only the requester or an admin can cancel.');
        abort_unless(in_array($req->status, ['pending', 'escalated'], true), 422, 'This request is already finalized.');
        DB::table('approval_requests')->where('id', $id)->update(['status' => 'cancelled', 'completed_at' => now(), 'updated_at' => now()]);
        $this->log($id, null, $user->id, 'cancelled', $remarks);
        if ($req->reference_type === 'pr') { DB::table('purchase_requisitions')->where('id', $req->reference_id)->where('status', 'pending_approval')->update(['status' => 'draft']); }
        if ($req->reference_type === 'warehouse_transfer') { DB::table('warehouse_transfers')->where('id', $req->reference_id)->where('status', 'requested')->update(['status' => 'cancelled', 'updated_at' => now()]); }
    }

    public function comment(User $user, int $id, string $text): void
    {
        $req = $this->request($id);
        abort_unless((int) $req->created_by === $user->id || $this->canAct($user, $req) || Hr::isAdmin($user) || $this->approvers($req)->contains($user->id), 403);
        $this->log($id, null, $user->id, 'commented', $text);
        $this->notifyUser((int) $req->created_by, 'Comment on '.$req->title, $text, $id, 'normal', $user->id);
    }

    public function remind(User $user, int $id): void
    {
        $req = $this->request($id);
        abort_unless((int) $req->created_by === $user->id || Hr::isAdmin($user), 403);
        abort_unless(in_array($req->status, ['pending', 'escalated'], true), 422, 'Nothing to remind: the request is finalized.');
        $this->log($id, null, $user->id, 'reminded', null);
        DB::table('approval_requests')->where('id', $id)->update(['last_reminder_at' => now()]);
        $this->notifyApprovers($req, "Reminder: approval pending — {$req->title}", 'Waiting '.$this->waiting($req).' for your decision.', true);
    }

    /* ======================================================= SLA / escalation job */

    /** @return array{reminded:int,escalated:int} */
    public function process(): array
    {
        $reminded = $escalated = 0;
        foreach (DB::table('approval_requests')->whereNull('deleted_at')->whereIn('status', ['pending', 'escalated'])->get() as $req) {
            $level = DB::table('approval_levels')->where('workflow_id', $req->workflow_id)->where('sequence', $req->current_level)->first();
            if (! $level) { continue; }

            if ($req->due_at && now()->greaterThan($req->due_at) && $level->escalate_to_role_id && (int) $req->escalated_role_id !== (int) $level->escalate_to_role_id) {
                DB::table('approval_requests')->where('id', $req->id)->update([
                    'escalated_role_id' => $level->escalate_to_role_id, 'escalation_count' => $req->escalation_count + 1, 'status' => 'escalated',
                    'due_at' => now()->addHours((int) $level->escalation_hours), 'last_reminder_at' => now(), 'updated_at' => now(),
                ]);
                $this->log((int) $req->id, $level->id, null, 'escalated', 'SLA of '.$level->escalation_hours.' h missed — escalated to '.DB::table('roles')->where('id', $level->escalate_to_role_id)->value('name'));
                $fresh = $this->request((int) $req->id);
                $this->notifyApprovers($fresh, "⚠ Escalated: {$req->title}", 'Overdue at level '.$req->current_level.' — now needs your decision.', true);
                $this->notifyUser((int) $req->created_by, "Your request was escalated: {$req->title}", 'It missed its approval deadline and went to a senior approver.', (int) $req->id, 'high');
                $escalated++;
                continue;
            }
            $since = $req->last_reminder_at ?? $req->created_at;
            if ($since && now()->diffInHours($since) >= (int) $level->reminder_hours) {
                DB::table('approval_requests')->where('id', $req->id)->update(['last_reminder_at' => now()]);
                $this->log((int) $req->id, $level->id, null, 'reminded', 'Automatic reminder');
                $this->notifyApprovers($this->request((int) $req->id), "Reminder: approval pending — {$req->title}", 'Waiting '.$this->waiting($req).'.', true);
                $reminded++;
            }
        }

        return ['reminded' => $reminded, 'escalated' => $escalated];
    }

    /* ============================================================ notifications */

    public function request(int $id): object
    {
        return DB::table('approval_requests')->whereNull('deleted_at')->where('id', $id)->first() ?? abort(404);
    }

    public function waiting(object $req): string
    {
        $h = (int) now()->diffInHours($req->created_at);

        return $h < 1 ? 'less than an hour' : ($h < 48 ? "{$h} h" : floor($h / 24).' days');
    }

    private function log(int $requestId, ?int $levelId, ?int $actorId, string $action, ?string $remarks, string $channel = 'app'): void
    {
        DB::table('approval_actions')->insert(['approval_request_id' => $requestId, 'level_id' => $levelId, 'actor_id' => $actorId ?? DB::table('approval_requests')->where('id', $requestId)->value('created_by'),
            'action' => $action, 'acted_at' => now(), 'remarks' => $remarks, 'channel' => $channel, 'created_at' => now(), 'updated_at' => now()]);
    }

    private function notifyUser(int $userId, string $title, string $message, int $requestId, string $priority = 'normal', ?int $by = null): void
    {
        if (! $userId || ! \Illuminate\Support\Facades\Schema::hasTable('user_notifications')) { return; }
        DB::table('user_notifications')->insert(['user_id' => $userId, 'created_by' => $by, 'title' => mb_substr($title, 0, 250), 'message' => $message ?: $title, 'type' => 'approval', 'priority' => $priority,
            'related_model' => 'approval_request', 'related_id' => $requestId, 'created_at' => now(), 'updated_at' => now()]);
    }

    /** In-app notification + email (with one-click approve link) to everyone who can act on the current level. */
    private function notifyApprovers(object $req, string $title, string $message, bool $reminder = false): void
    {
        $level = DB::table('approval_levels')->where('workflow_id', $req->workflow_id)->where('sequence', $req->current_level)->first();
        $ids = $this->approvers($req, $level);
        if ($ids->isEmpty()) {
            // nobody holds the configured role/user: tell the Super Admins so the request never sits unseen
            $ids = DB::table('user_roles')->whereIn('role_id', DB::table('roles')->where('name', 'Super Admin')->pluck('id'))->pluck('user_id');
            $message = 'No approver is assigned for this level — please decide or fix the workflow. '.$message;
        }
        foreach (DB::table('users')->whereIn('id', $ids->all())->get(['id', 'name', 'email']) as $u) {
            $this->notifyUser((int) $u->id, $title, $message, (int) $req->id, $reminder ? 'high' : 'normal');
            if ($u->email && $level) {
                try {
                    $link = $this->tokenLink((int) $req->id, (int) $level->id, (int) $u->id);
                    Mail::raw("{$title}\n\n{$message}\n\nReview & decide (no login needed, valid 7 days):\n{$link}\n", fn ($m) => $m->to($u->email)->subject($title));
                } catch (\Throwable $e) {
                    report($e); // mail not configured must never block an approval
                }
            }
        }
    }

    private function tokenLink(int $requestId, int $levelId, int $userId): string
    {
        $raw = bin2hex(random_bytes(24));
        DB::table('approval_tokens')->insert(['approval_request_id' => $requestId, 'level_id' => $levelId, 'user_id' => $userId, 'token_hash' => hash('sha256', $raw), 'expires_at' => now()->addDays(7), 'created_at' => now(), 'updated_at' => now()]);

        return rtrim((string) config('app.url'), '/').'/api/company/approval-workflows/public/'.$raw;
    }
}
