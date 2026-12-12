<?php

declare(strict_types=1);

namespace App\Modules\Company\HR\Support;

use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/** Month-level attendance maths shared by the attendance summary and payroll. */
final class AttendanceCalculator
{
    /**
     * @return array{present:int,half_days:int,paid_leave:float,unpaid_leave:float,absent:float,offs:int,working_days:float,payable_days:float,lop_days:float,late:int,worked_hours:float,overtime_hours:float,days_elapsed:int}
     */
    public static function month(int $employeeId, string $month, ?Carbon $asOf = null): array
    {
        $start = Carbon::parse("{$month}-01")->startOfDay();
        $end = $start->copy()->endOfMonth()->startOfDay();
        $until = $asOf && $asOf->lt($end) ? $asOf->copy()->startOfDay() : $end;
        if ($until->lt($start)) {
            $until = $start->copy()->subDay();
        }

        $holidays = Hr::holidays($month);
        $att = DB::table('hr_attendance')->where('employee_id', $employeeId)->whereBetween('date', [$start->toDateString(), $end->toDateString()])->get()->keyBy('date');
        $leaves = DB::table('hr_leave_requests as l')->join('hr_leave_types as t', 't.id', '=', 'l.leave_type_id')
            ->where('l.employee_id', $employeeId)->where('l.status', 'approved')
            ->where('l.from_date', '<=', $end->toDateString())->where('l.to_date', '>=', $start->toDateString())
            ->get(['l.from_date', 'l.to_date', 'l.half_day', 't.is_paid']);

        $present = $half = $offs = $late = $elapsedWorking = 0;
        $paidLeave = $unpaidLeave = $absent = 0.0;

        for ($d = $start->copy(); $d->lte($until); $d->addDay()) {
            $key = $d->toDateString();
            if ($d->isSunday() || isset($holidays[$key])) {
                $offs++;
                continue;
            }
            $elapsedWorking++;
            $row = $att[$key] ?? null;
            $leave = $leaves->first(fn ($l) => $l->from_date <= $key && $l->to_date >= $key);

            if ($row && $row->status === 'present') {
                $present++;
                $late += $row->is_late ? 1 : 0;
            } elseif ($row && $row->status === 'half_day') {
                $half++;
                $late += $row->is_late ? 1 : 0;
                if ($leave) { // other half covered by leave
                    $leave->is_paid ? $paidLeave += 0.5 : $unpaidLeave += 0.5;
                } else {
                    $absent += 0.5;
                }
            } elseif ($leave) {
                $v = $leave->half_day ? 0.5 : 1.0;
                $leave->is_paid ? $paidLeave += $v : $unpaidLeave += $v;
                if ($leave->half_day) {
                    $absent += 0.5;
                }
            } else {
                $absent += 1;
            }
        }

        $payable = $present + 0.5 * $half + $paidLeave + $offs;
        $mins = (int) $att->sum('worked_minutes');

        return [
            'present' => $present, 'half_days' => $half, 'paid_leave' => $paidLeave, 'unpaid_leave' => $unpaidLeave,
            'absent' => $absent, 'offs' => $offs, 'working_days' => (float) $elapsedWorking, 'payable_days' => $payable,
            'lop_days' => max(0.0, $elapsedWorking - ($present + 0.5 * $half + $paidLeave)), 'late' => $late,
            'worked_hours' => round($mins / 60, 1), 'overtime_hours' => round(((int) $att->sum('overtime_minutes')) / 60, 1),
            'days_elapsed' => (int) $until->diffInDays($start) + 1,
        ];
    }
}
