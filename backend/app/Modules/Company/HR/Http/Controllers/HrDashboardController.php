<?php

declare(strict_types=1);

namespace App\Modules\Company\HR\Http\Controllers;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

final class HrDashboardController extends Controller
{
    public function summary(): JsonResponse
    {
        $emp = fn () => DB::table('employees')->whereNull('deleted_at');
        $active = $emp()->whereIn('status', ['active', 'on_notice'])->count();
        $today = now()->toDateString();

        $att = DB::table('hr_attendance')->where('date', $today)->get();
        $onLeave = DB::table('hr_leave_requests')->where('status', 'approved')->where('from_date', '<=', $today)->where('to_date', '>=', $today)->distinct('employee_id')->count('employee_id');
        $marked = $att->whereIn('status', ['present', 'half_day'])->count();

        $exits90 = $emp()->whereIn('status', ['resigned', 'terminated'])->where('exit_date', '>=', now()->subDays(90)->toDateString())->count();

        // upcoming birthdays / work anniversaries in the next 30 days
        $people = $emp()->whereIn('status', ['active', 'on_notice'])->get(['id', 'name', 'date_of_birth', 'join_date']);
        $soon = function (?string $date) {
            if (! $date) { return null; }
            $d = Carbon::parse($date)->setYear(now()->year);
            if ($d->lt(now()->startOfDay())) { $d->addYear(); }
            $diff = (int) now()->startOfDay()->diffInDays($d);

            return $diff <= 30 ? ['in_days' => $diff, 'date' => $d->toDateString()] : null;
        };
        $birthdays = $people->map(fn ($p) => ($s = $soon($p->date_of_birth)) ? ['name' => $p->name] + $s : null)->filter()->sortBy('in_days')->take(8)->values();
        $anniv = $people->map(fn ($p) => $p->join_date && Carbon::parse($p->join_date)->year < now()->year && ($s = $soon($p->join_date)) ? ['name' => $p->name, 'years' => now()->year - Carbon::parse($p->join_date)->year + ($s['in_days'] > 0 && Carbon::parse($s['date'])->year > now()->year ? 1 : 0)] + $s : null)->filter()->sortBy('in_days')->take(8)->values();

        return response()->json(['data' => [
            'headcount' => $active, 'total_employees' => $emp()->count(),
            'new_joiners_30d' => $emp()->where('join_date', '>=', now()->subDays(30)->toDateString())->count(),
            'exits_90d' => $exits90, 'attrition_pct' => ($active + $exits90) > 0 ? round($exits90 / ($active + $exits90) * 100, 1) : 0,
            'field_staff' => $emp()->whereIn('status', ['active', 'on_notice'])->where('is_field_staff', true)->count(),
            'today' => ['present' => $att->where('status', 'present')->count(), 'half_day' => $att->where('status', 'half_day')->count(), 'late' => $att->where('is_late', true)->count(),
                'on_leave' => $onLeave, 'not_marked' => max(0, $active - $marked - $onLeave)],
            'pending_leave' => DB::table('hr_leave_requests')->where('status', 'pending')->count(),
            'by_department' => DB::table('employees')->whereNull('employees.deleted_at')->whereIn('employees.status', ['active', 'on_notice'])->leftJoin('hr_departments as d', 'd.id', '=', 'employees.department_id')->groupBy('d.name')->selectRaw('COALESCE(d.name, "Unassigned") as name, COUNT(*) as value')->orderByDesc('value')->get(),
            'by_type' => $emp()->whereIn('status', ['active', 'on_notice'])->groupBy('employment_type')->selectRaw('employment_type as name, COUNT(*) as value')->get(),
            'by_status' => $emp()->groupBy('status')->selectRaw('status as name, COUNT(*) as value')->get(),
            'attendance_trend' => collect(range(13, 0))->map(function ($i) {
                $d = now()->subDays($i)->toDateString();

                return ['date' => $d, 'present' => DB::table('hr_attendance')->where('date', $d)->whereIn('status', ['present', 'half_day'])->count(), 'late' => DB::table('hr_attendance')->where('date', $d)->where('is_late', true)->count()];
            })->values(),
            'probation_ending' => $emp()->whereNotNull('probation_end_date')->whereBetween('probation_end_date', [$today, now()->addDays(30)->toDateString()])->get(['id', 'name', 'probation_end_date']),
            'payroll' => DB::table('hr_payroll_runs')->orderByDesc('month')->limit(6)->get(['month', 'status', 'total_gross', 'total_net'])->reverse()->values(),
            'recruitment' => ['open_positions' => (int) DB::table('hr_job_openings')->whereNull('deleted_at')->where('status', 'open')->sum('positions'),
                'pipeline' => DB::table('hr_candidates')->whereNull('deleted_at')->groupBy('stage')->selectRaw('stage as name, COUNT(*) as value')->get()],
            'tracking' => ['online' => DB::table('hr_staff_locations')->where('recorded_at', '>=', now()->subMinutes(5))->distinct('user_id')->count('user_id'),
                'on_duty' => DB::table('hr_attendance')->where('date', $today)->whereNotNull('check_in_at')->whereNull('check_out_at')->count()],
            'birthdays' => $birthdays, 'anniversaries' => $anniv,
        ]]);
    }
}
