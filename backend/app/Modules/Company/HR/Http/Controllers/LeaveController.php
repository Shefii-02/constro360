<?php

declare(strict_types=1);

namespace App\Modules\Company\HR\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\HR\Support\Hr;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class LeaveController extends Controller
{
    /** Balances per leave type for me (or for ?employee_id= when allowed). */
    public function balances(Request $request): JsonResponse
    {
        $empId = $this->targetEmployee($request);
        $year = (int) $request->query('year', now()->year);
        $used = DB::table('hr_leave_requests')->where('employee_id', $empId)->where('status', 'approved')->whereYear('from_date', $year)->groupBy('leave_type_id')->selectRaw('leave_type_id, SUM(days) d')->pluck('d', 'leave_type_id');
        $pending = DB::table('hr_leave_requests')->where('employee_id', $empId)->where('status', 'pending')->whereYear('from_date', $year)->groupBy('leave_type_id')->selectRaw('leave_type_id, SUM(days) d')->pluck('d', 'leave_type_id');

        return response()->json(['data' => DB::table('hr_leave_types')->where('active', true)->get()->map(fn ($t) => [
            'leave_type_id' => $t->id, 'name' => $t->name, 'code' => $t->code, 'is_paid' => (bool) $t->is_paid, 'quota' => (float) $t->annual_quota,
            'used' => (float) ($used[$t->id] ?? 0), 'pending' => (float) ($pending[$t->id] ?? 0), 'balance' => (float) $t->annual_quota - (float) ($used[$t->id] ?? 0) - (float) ($pending[$t->id] ?? 0),
        ])]);
    }

    /** scope=mine (default) | approvals (waiting on me) | all (HR). */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $scope = $request->query('scope', 'mine');
        $me = Hr::employeeFor($user);
        $q = DB::table('hr_leave_requests as l')->join('employees as e', 'e.id', '=', 'l.employee_id')->join('hr_leave_types as t', 't.id', '=', 'l.leave_type_id')
            ->leftJoin('users as u', 'u.id', '=', 'l.decided_by')->whereNull('e.deleted_at');

        if ($scope === 'mine') {
            $q->where('l.employee_id', $me->id ?? 0);
        } else {
            $visible = Hr::visibleEmployeeIds($user);
            abort_if($visible === [] || ($visible !== null && ! Hr::isProjectManager($user) && ! $me), 403);
            $q->when($visible !== null, fn ($b) => $b->whereIn('l.employee_id', $visible));
            if ($scope === 'approvals') {
                $q->where('l.status', 'pending')->where('l.employee_id', '!=', $me->id ?? 0);
            }
        }
        $q->when($request->query('status'), fn ($b, $v) => $b->where('l.status', $v))
            ->when($request->query('month'), fn ($b, $m) => $b->where('l.from_date', '<=', Carbon::parse("$m-01")->endOfMonth()->toDateString())->where('l.to_date', '>=', "$m-01"));

        return response()->json(['data' => $q->orderByDesc('l.id')->limit(300)->get(['l.*', 'e.name as employee', 'e.employee_code', 't.name as leave_type', 't.code as leave_code', 'u.name as decided_by_name'])]);
    }

    public function apply(Request $request): JsonResponse
    {
        $d = $request->validate(['employee_id' => 'nullable|exists:employees,id', 'leave_type_id' => 'required|exists:hr_leave_types,id', 'from_date' => 'required|date', 'to_date' => 'required|date|after_or_equal:from_date', 'half_day' => 'sometimes|boolean', 'reason' => 'nullable|string|max:500']);
        // Own leave by default. HR (or a manager, for their team) can apply on someone else's behalf.
        $own = Hr::employeeFor($request->user());
        if (! empty($d['employee_id']) && (int) $d['employee_id'] !== (int) $own?->id) {
            $visible = Hr::visibleEmployeeIds($request->user());
            abort_if(! Hr::isAdmin($request->user()) && ($visible === null || ! in_array((int) $d['employee_id'], $visible, true)), 403, 'You can only apply leave for people in your team.');
            $emp = DB::table('employees')->where('id', $d['employee_id'])->whereNull('deleted_at')->first() ?? abort(422, 'Employee not found.');
        } else {
            $emp = $own ?? abort(422, 'No employee profile is linked to your login.');
        }
        unset($d['employee_id']);
        $half = (bool) ($d['half_day'] ?? false);
        if ($half && $d['from_date'] !== $d['to_date']) {
            abort(422, 'A half-day leave must be a single day.');
        }
        $days = $half ? 0.5 : $this->countDays($d['from_date'], $d['to_date']);
        if ($days <= 0) {
            abort(422, 'The selected dates are all holidays / weekly offs.');
        }
        $overlap = DB::table('hr_leave_requests')->where('employee_id', $emp->id)->whereIn('status', ['pending', 'approved'])
            ->where('from_date', '<=', $d['to_date'])->where('to_date', '>=', $d['from_date'])->exists();
        abort_if($overlap, 422, 'There is already a leave request overlapping these dates.');

        $type = DB::table('hr_leave_types')->find($d['leave_type_id']);
        if ($type->is_paid && (float) $type->annual_quota > 0) {
            $year = Carbon::parse($d['from_date'])->year;
            $taken = (float) DB::table('hr_leave_requests')->where('employee_id', $emp->id)->where('leave_type_id', $type->id)->whereIn('status', ['pending', 'approved'])->whereYear('from_date', $year)->sum('days');
            abort_if($taken + $days > (float) $type->annual_quota, 422, sprintf('Insufficient %s balance: %.1f day(s) left.', $type->name, (float) $type->annual_quota - $taken));
        }

        $id = DB::table('hr_leave_requests')->insertGetId($d + ['half_day' => $half, 'employee_id' => $emp->id, 'days' => $days, 'status' => 'pending', 'created_at' => now(), 'updated_at' => now()]);

        return response()->json(['data' => DB::table('hr_leave_requests')->find($id)], 201);
    }

    public function decide(Request $request, int $id): JsonResponse
    {
        $d = $request->validate(['decision' => 'required|in:approved,rejected', 'remarks' => 'nullable|string|max:500']);
        $leave = DB::table('hr_leave_requests')->where('id', $id)->first() ?? abort(404);
        abort_if($leave->status !== 'pending', 422, 'This request has already been decided.');

        $user = $request->user();
        $me = Hr::employeeFor($user);
        // Nobody approves their own leave, admins included: someone else has to decide it.
        abort_if($me && (int) $me->id === (int) $leave->employee_id, 403, 'You cannot approve or reject your own leave.');
        $visible = Hr::visibleEmployeeIds($user);
        abort_if($visible !== null && ! in_array($leave->employee_id, $visible, true), 403, 'This employee is not in your team.');

        DB::table('hr_leave_requests')->where('id', $id)->update(['status' => $d['decision'], 'decided_by' => $user->id, 'decided_at' => now(), 'decision_remarks' => $d['remarks'] ?? null, 'updated_at' => now()]);

        return response()->json(['data' => DB::table('hr_leave_requests')->find($id)]);
    }

    public function cancel(Request $request, int $id): JsonResponse
    {
        $me = Hr::employeeFor($request->user());
        $leave = DB::table('hr_leave_requests')->where('id', $id)->first() ?? abort(404);
        abort_unless(($me && $me->id === $leave->employee_id) || Hr::isAdmin($request->user()), 403);
        abort_if(! in_array($leave->status, ['pending', 'approved'], true) || $leave->to_date < now()->toDateString(), 422, 'This leave can no longer be cancelled.');
        DB::table('hr_leave_requests')->where('id', $id)->update(['status' => 'cancelled', 'updated_at' => now()]);

        return response()->json(['message' => 'Leave cancelled.']);
    }

    /** Who is away in a month (team calendar). */
    public function calendar(Request $request): JsonResponse
    {
        $month = $request->query('month', now()->format('Y-m'));
        $visible = Hr::visibleEmployeeIds($request->user());

        return response()->json([
            'data' => DB::table('hr_leave_requests as l')->join('employees as e', 'e.id', '=', 'l.employee_id')->join('hr_leave_types as t', 't.id', '=', 'l.leave_type_id')
                ->where('l.status', 'approved')->where('l.from_date', '<=', Carbon::parse("$month-01")->endOfMonth()->toDateString())->where('l.to_date', '>=', "$month-01")
                ->when($visible !== null, fn ($q) => $q->whereIn('l.employee_id', $visible))
                ->get(['l.id', 'l.from_date', 'l.to_date', 'l.days', 'e.name as employee', 't.name as leave_type']),
            'holidays' => DB::table('hr_holidays')->where('holiday_date', 'like', "$month-%")->get(['holiday_date', 'name']),
        ]);
    }

    private function targetEmployee(Request $request): int
    {
        $me = Hr::employeeFor($request->user());
        $want = (int) $request->query('employee_id', $me->id ?? 0);
        if ($me && $want === $me->id) {
            return $want;
        }
        $visible = Hr::visibleEmployeeIds($request->user());
        abort_if($visible !== null && ! in_array($want, $visible, true), 403);

        return $want;
    }

    private function countDays(string $from, string $to): float
    {
        $hol = DB::table('hr_holidays')->whereBetween('holiday_date', [$from, $to])->pluck('holiday_date')->map(fn ($d) => substr((string) $d, 0, 10))->all();
        $n = 0;
        for ($d = Carbon::parse($from); $d->lte(Carbon::parse($to)); $d->addDay()) {
            if (! $d->isSunday() && ! in_array($d->toDateString(), $hol, true)) {
                $n++;
            }
        }

        return (float) $n;
    }
}
