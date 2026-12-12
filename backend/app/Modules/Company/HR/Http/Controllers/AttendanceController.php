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

/** GPS-stamped check-in / check-out, daily board, monthly summary and manual corrections. */
final class AttendanceController extends Controller
{
    /** My status for today + month summary + the projects I can check in to. */
    public function me(Request $request): JsonResponse
    {
        $emp = Hr::employeeFor($request->user());
        if (! $emp) {
            return response()->json(['data' => ['employee' => null]]);
        }
        $today = DB::table('hr_attendance')->where('employee_id', $emp->id)->where('date', now()->toDateString())->first();
        $shift = $emp->shift_id ? DB::table('hr_shifts')->find($emp->shift_id) : null;

        return response()->json(['data' => [
            'employee' => ['id' => $emp->id, 'name' => $emp->name, 'employee_code' => $emp->employee_code, 'is_field_staff' => (bool) $emp->is_field_staff],
            'today' => $today, 'shift' => $shift,
            'projects' => DB::table('projects')->whereNull('deleted_at')->whereIn('status', ['planning', 'active'])
                ->get(['id', 'project_code', 'name', 'site_latitude', 'site_longitude', 'geofence_radius_m']),
            'month' => AttendanceCalculator::month($emp->id, now()->format('Y-m'), now()),
            'recent' => DB::table('hr_attendance')->where('employee_id', $emp->id)->orderByDesc('date')->limit(10)->get(),
        ]]);
    }

    public function checkIn(Request $request): JsonResponse
    {
        $emp = Hr::employeeFor($request->user()) ?? abort(422, 'No employee profile is linked to your login. Ask HR to link it.');
        $d = $request->validate(['lat' => 'required|numeric|between:-90,90', 'lng' => 'required|numeric|between:-180,180', 'accuracy' => 'nullable|numeric', 'project_id' => 'nullable|exists:projects,id', 'notes' => 'nullable|string|max:255', 'source' => 'nullable|in:mobile,web']);
        $date = now()->toDateString();

        $existing = DB::table('hr_attendance')->where('employee_id', $emp->id)->where('date', $date)->first();
        if ($existing && $existing->check_in_at) {
            abort(422, 'You have already checked in today.');
        }

        $projectId = $d['project_id'] ?? DB::table('project_teams')->where('user_id', $request->user()->id)->value('project_id');
        $geo = Hr::geofence($projectId ? (int) $projectId : null, (float) $d['lat'], (float) $d['lng']);
        $shift = $emp->shift_id ? DB::table('hr_shifts')->find($emp->shift_id) : null;
        $late = $shift && now()->gt(Carbon::parse(now()->toDateString().' '.$shift->start_time)->addMinutes((int) $shift->grace_minutes));

        $row = [
            'check_in_at' => now(), 'check_in_lat' => $d['lat'], 'check_in_lng' => $d['lng'], 'check_in_distance_m' => $geo['distance_m'],
            'check_in_in_geofence' => $geo['inside'], 'project_id' => $projectId, 'status' => 'present', 'is_late' => $late,
            'source' => $d['source'] ?? 'mobile', 'notes' => $d['notes'] ?? null, 'updated_at' => now(),
        ];
        $existing
            ? DB::table('hr_attendance')->where('id', $existing->id)->update($row)
            : DB::table('hr_attendance')->insert($row + ['employee_id' => $emp->id, 'date' => $date, 'created_at' => now()]);

        $this->ping($request->user()->id, $emp->id, $projectId, (float) $d['lat'], (float) $d['lng'], $d['accuracy'] ?? null);

        return response()->json(['data' => DB::table('hr_attendance')->where('employee_id', $emp->id)->where('date', $date)->first(), 'geofence' => $geo, 'late' => $late], 201);
    }

    public function checkOut(Request $request): JsonResponse
    {
        $emp = Hr::employeeFor($request->user()) ?? abort(422, 'No employee profile is linked to your login.');
        $d = $request->validate(['lat' => 'required|numeric|between:-90,90', 'lng' => 'required|numeric|between:-180,180', 'accuracy' => 'nullable|numeric']);
        $row = DB::table('hr_attendance')->where('employee_id', $emp->id)->where('date', now()->toDateString())->first();
        if (! $row || ! $row->check_in_at) {
            abort(422, 'You have not checked in today.');
        }
        if ($row->check_out_at) {
            abort(422, 'You have already checked out today.');
        }

        $mins = (int) Carbon::parse($row->check_in_at)->diffInMinutes(now());
        $shift = $emp->shift_id ? DB::table('hr_shifts')->find($emp->shift_id) : null;
        $full = $shift->min_full_day_minutes ?? 420;
        $shiftLen = $shift ? (int) Carbon::parse($shift->start_time)->diffInMinutes(Carbon::parse($shift->end_time)) : 540;
        $status = $mins >= $full ? 'present' : 'half_day'; // below the full-day threshold is a half day (HR can correct)
        $geo = Hr::geofence($row->project_id ? (int) $row->project_id : null, (float) $d['lat'], (float) $d['lng']);

        DB::table('hr_attendance')->where('id', $row->id)->update([
            'check_out_at' => now(), 'check_out_lat' => $d['lat'], 'check_out_lng' => $d['lng'], 'check_out_in_geofence' => $geo['inside'],
            'worked_minutes' => $mins, 'overtime_minutes' => max(0, $mins - $shiftLen), 'status' => $status, 'updated_at' => now(),
        ]);
        $this->ping($request->user()->id, $emp->id, $row->project_id, (float) $d['lat'], (float) $d['lng'], $d['accuracy'] ?? null);

        return response()->json(['data' => DB::table('hr_attendance')->find($row->id), 'geofence' => $geo]);
    }

    /** Daily board: every visible active employee with their status for the date. */
    public function board(Request $request): JsonResponse
    {
        $date = Carbon::parse($request->query('date', now()->toDateString()));
        $key = $date->toDateString();
        $visible = Hr::visibleEmployeeIds($request->user());

        $emps = DB::table('employees as e')->whereNull('e.deleted_at')->whereIn('e.status', ['active', 'on_notice'])
            ->leftJoin('hr_departments as d', 'd.id', '=', 'e.department_id')
            ->when($visible !== null, fn ($q) => $q->whereIn('e.id', $visible))
            ->when($request->query('department_id'), fn ($q, $v) => $q->where('e.department_id', $v))
            ->orderBy('e.name')->get(['e.id', 'e.employee_code', 'e.name', 'e.is_field_staff', 'd.name as department']);
        $att = DB::table('hr_attendance')->whereDate('date', $key)->get()->keyBy('employee_id');
        $leave = DB::table('hr_leave_requests as l')->join('hr_leave_types as t', 't.id', '=', 'l.leave_type_id')->where('l.status', 'approved')
            ->where('l.from_date', '<=', $key)->where('l.to_date', '>=', $key)->pluck('t.name', 'l.employee_id');
        $holiday = Hr::holidays($date->format('Y-m'))[$key] ?? null;
        $off = $date->isSunday();
        $projects = DB::table('projects')->pluck('name', 'id');

        $rows = $emps->map(function ($e) use ($att, $leave, $holiday, $off, $date, $projects) {
            $a = $att[$e->id] ?? null;
            $status = $a ? $a->status : ($leave[$e->id] ?? null ? 'on_leave' : ($holiday ? 'holiday' : ($off ? 'weekly_off' : ($date->isFuture() || $date->isToday() ? 'not_marked' : 'absent'))));

            return [
                'employee_id' => $e->id, 'employee_code' => $e->employee_code, 'name' => $e->name, 'department' => $e->department, 'is_field_staff' => (bool) $e->is_field_staff,
                'status' => $status, 'leave_type' => $leave[$e->id] ?? null, 'is_late' => (bool) ($a->is_late ?? false),
                'check_in_at' => $a->check_in_at ?? null, 'check_out_at' => $a->check_out_at ?? null, 'worked_minutes' => (int) ($a->worked_minutes ?? 0),
                'project' => $a && $a->project_id ? ($projects[$a->project_id] ?? null) : null,
                'check_in_in_geofence' => $a->check_in_in_geofence ?? null, 'check_in_distance_m' => $a->check_in_distance_m ?? null, 'source' => $a->source ?? null,
                'check_in_lat' => $a->check_in_lat ?? null, 'check_in_lng' => $a->check_in_lng ?? null,
            ];
        });

        $count = fn (string $s) => $rows->where('status', $s)->count();

        return response()->json(['data' => $rows->values(), 'summary' => [
            'date' => $key, 'total' => $rows->count(), 'present' => $count('present'), 'half_day' => $count('half_day'), 'late' => $rows->where('is_late', true)->count(),
            'on_leave' => $count('on_leave'), 'absent' => $count('absent'), 'not_marked' => $count('not_marked'), 'holiday' => $holiday, 'weekly_off' => $off,
            'outside_geofence' => $rows->where('check_in_in_geofence', false)->count(),
        ]]);
    }

    /** Monthly summary per employee. */
    public function summary(Request $request): JsonResponse
    {
        $month = $request->query('month', now()->format('Y-m'));
        $visible = Hr::visibleEmployeeIds($request->user());
        $emps = DB::table('employees as e')->whereNull('e.deleted_at')->whereIn('e.status', ['active', 'on_notice'])
            ->leftJoin('hr_departments as d', 'd.id', '=', 'e.department_id')
            ->when($visible !== null, fn ($q) => $q->whereIn('e.id', $visible))
            ->orderBy('e.name')->get(['e.id', 'e.employee_code', 'e.name', 'd.name as department']);
        $asOf = $month === now()->format('Y-m') ? now() : null;

        return response()->json(['data' => $emps->map(fn ($e) => (array) $e + AttendanceCalculator::month($e->id, $month, $asOf))->values(), 'month' => $month]);
    }

    /** One employee's daily records for a date range (calendar / timesheet). */
    public function history(Request $request, int $employeeId): JsonResponse
    {
        $visible = Hr::visibleEmployeeIds($request->user());
        abort_if($visible !== null && ! in_array($employeeId, $visible, true), 403);
        $from = $request->query('from', now()->startOfMonth()->toDateString());
        $to = $request->query('to', now()->toDateString());

        return response()->json(['data' => DB::table('hr_attendance as a')->leftJoin('projects as p', 'p.id', '=', 'a.project_id')
            ->where('a.employee_id', $employeeId)->whereBetween('a.date', [$from, $to])->orderByDesc('a.date')->get(['a.*', 'p.name as project'])]);
    }

    /** HR correction: mark / fix a day. */
    public function manual(Request $request): JsonResponse
    {
        $d = $request->validate([
            'employee_id' => 'required|exists:employees,id', 'date' => 'required|date|before_or_equal:today', 'status' => 'required|in:present,half_day,absent,on_leave',
            'check_in' => 'nullable|date_format:H:i', 'check_out' => 'nullable|date_format:H:i', 'project_id' => 'nullable|exists:projects,id', 'notes' => 'nullable|string|max:255',
        ]);
        $in = $d['check_in'] ?? null ? Carbon::parse($d['date'].' '.$d['check_in']) : null;
        $out = $d['check_out'] ?? null ? Carbon::parse($d['date'].' '.$d['check_out']) : null;
        $mins = $in && $out ? (int) $in->diffInMinutes($out) : 0;

        DB::table('hr_attendance')->updateOrInsert(['employee_id' => $d['employee_id'], 'date' => $d['date']], [
            'status' => $d['status'], 'check_in_at' => $in, 'check_out_at' => $out, 'worked_minutes' => $mins, 'project_id' => $d['project_id'] ?? null,
            'source' => 'manual', 'notes' => $d['notes'] ?? 'Corrected by HR', 'updated_at' => now(), 'created_at' => now(),
        ]);

        return response()->json(['message' => 'Attendance saved.']);
    }

    private function ping(int $userId, int $employeeId, mixed $projectId, float $lat, float $lng, mixed $accuracy): void
    {
        DB::table('hr_staff_locations')->insert([
            'user_id' => $userId, 'employee_id' => $employeeId, 'project_id' => $projectId, 'lat' => $lat, 'lng' => $lng,
            'accuracy_m' => $accuracy, 'recorded_at' => now(),
        ]);
    }
}
