<?php

declare(strict_types=1);

namespace App\Modules\Company\HR\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\HR\Support\AttendanceCalculator;
use App\Modules\Company\HR\Support\Hr;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class PayrollController extends Controller
{
    public function runs(): JsonResponse
    {
        return response()->json(['data' => DB::table('hr_payroll_runs')->orderByDesc('month')->get()->map(fn ($r) => (array) $r + ['employees' => DB::table('hr_payslips')->where('payroll_run_id', $r->id)->count()])]);
    }

    public function show(int $id): JsonResponse
    {
        $run = DB::table('hr_payroll_runs')->find($id) ?? abort(404);
        $slips = DB::table('hr_payslips as p')->join('employees as e', 'e.id', '=', 'p.employee_id')->leftJoin('hr_departments as d', 'd.id', '=', 'e.department_id')
            ->where('p.payroll_run_id', $id)->orderBy('e.name')->get(['p.*', 'e.name as employee', 'e.employee_code', 'd.name as department']);

        return response()->json(['data' => $run, 'payslips' => $slips]);
    }

    /** Generate (or regenerate while still draft) the run for a month from attendance + salary structures. */
    public function generate(Request $request): JsonResponse
    {
        $d = $request->validate(['month' => ['required', 'regex:/^\d{4}-(0[1-9]|1[0-2])$/']]);
        $month = $d['month'];
        abort_if($month > now()->format('Y-m'), 422, 'Cannot run payroll for a future month.');
        $existing = DB::table('hr_payroll_runs')->where('month', $month)->first();
        abort_if($existing && $existing->status !== 'draft', 422, 'This month is already finalized.');

        // With no attendance at all, every employee is treated as absent and nearly all pay is deducted as loss of pay.
        $hasAttendance = DB::table('hr_attendance')->where('date', 'like', "$month-%")->exists();
        if (! $hasAttendance && ! $request->boolean('confirm_no_attendance')) {
            return response()->json([
                'message' => "There is no attendance recorded for {$month}. Payroll would deduct nearly all pay as loss of pay. Run it anyway?",
                'requires_confirmation' => true,
            ], 422);
        }

        $runId = DB::transaction(function () use ($month, $existing, $request) {
            $runId = $existing->id ?? DB::table('hr_payroll_runs')->insertGetId(['month' => $month, 'status' => 'draft', 'generated_by' => $request->user()->id, 'created_at' => now(), 'updated_at' => now()]);
            DB::table('hr_payslips')->where('payroll_run_id', $runId)->delete();

            $daysInMonth = (float) Carbon::parse("$month-01")->daysInMonth;
            $workingDays = Hr::workingDays($month);
            $asOf = $month === now()->format('Y-m') ? now() : null;
            $end = Carbon::parse("$month-01")->endOfMonth()->toDateString();
            $tot = ['gross' => 0.0, 'ded' => 0.0, 'net' => 0.0];

            foreach (DB::table('employees')->whereNull('deleted_at')->whereIn('status', ['active', 'on_notice'])->where(fn ($q) => $q->whereNull('join_date')->orWhere('join_date', '<=', $end))->get() as $e) {
                $s = DB::table('hr_salary_structures')->where('employee_id', $e->id)->where('effective_from', '<=', $end)->orderByDesc('effective_from')->orderByDesc('id')->first();
                if (! $s) {
                    continue;
                }
                $m = AttendanceCalculator::month($e->id, $month, $asOf);
                $fixed = (float) $s->basic + (float) $s->hra + (float) $s->allowances;
                $lop = (float) $m['lop_days'];
                $lopDed = round($fixed / $daysInMonth * $lop, 2);
                $hourly = $workingDays > 0 ? (float) $s->basic / ($workingDays * 8) : 0;
                $otPay = round($m['overtime_hours'] * $hourly * (float) $s->overtime_rate_multiplier, 2);
                $gross = round($fixed + $otPay, 2);
                $pf = round((float) $s->basic * (float) $s->pf_percent / 100, 2);
                $ded = round($pf + (float) $s->professional_tax + (float) $s->tds + $lopDed, 2);
                $net = round($gross - $ded, 2);

                DB::table('hr_payslips')->insert([
                    'payroll_run_id' => $runId, 'employee_id' => $e->id, 'days_in_month' => $daysInMonth, 'payable_days' => $daysInMonth - $lop, 'lop_days' => $lop,
                    'overtime_hours' => $m['overtime_hours'], 'basic' => $s->basic, 'hra' => $s->hra, 'allowances' => $s->allowances, 'overtime_pay' => $otPay, 'gross' => $gross,
                    'pf' => $pf, 'professional_tax' => $s->professional_tax, 'tds' => $s->tds, 'lop_deduction' => $lopDed, 'total_deductions' => $ded, 'net_pay' => $net,
                    'created_at' => now(), 'updated_at' => now(),
                ]);
                $tot['gross'] += $gross; $tot['ded'] += $ded; $tot['net'] += $net;
            }
            DB::table('hr_payroll_runs')->where('id', $runId)->update(['total_gross' => $tot['gross'], 'total_deductions' => $tot['ded'], 'total_net' => $tot['net'], 'updated_at' => now()]);

            return $runId;
        });

        return response()->json(['data' => DB::table('hr_payroll_runs')->find($runId)], 201);
    }

    public function finalize(int $id): JsonResponse
    {
        $run = DB::table('hr_payroll_runs')->find($id) ?? abort(404);
        abort_if($run->status !== 'draft', 422, 'Only a draft run can be finalized.');
        DB::table('hr_payroll_runs')->where('id', $id)->update(['status' => 'finalized', 'finalized_at' => now(), 'updated_at' => now()]);

        return response()->json(['data' => DB::table('hr_payroll_runs')->find($id)]);
    }

    public function markPaid(int $id): JsonResponse
    {
        $run = DB::table('hr_payroll_runs')->find($id) ?? abort(404);
        abort_if($run->status !== 'finalized', 422, 'Finalize the run before marking it paid.');
        DB::table('hr_payroll_runs')->where('id', $id)->update(['status' => 'paid', 'paid_at' => now(), 'updated_at' => now()]);

        return response()->json(['data' => DB::table('hr_payroll_runs')->find($id)]);
    }

    /** My own payslips (finalized / paid only). */
    public function mine(Request $request): JsonResponse
    {
        $me = Hr::employeeFor($request->user());

        return response()->json(['data' => $me ? DB::table('hr_payslips as p')->join('hr_payroll_runs as r', 'r.id', '=', 'p.payroll_run_id')
            ->where('p.employee_id', $me->id)->whereIn('r.status', ['finalized', 'paid'])->orderByDesc('r.month')->get(['p.*', 'r.month', 'r.status']) : []]);
    }
}
