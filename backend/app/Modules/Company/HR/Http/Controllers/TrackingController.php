<?php

declare(strict_types=1);

namespace App\Modules\Company\HR\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\HR\Support\Hr;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** GPS staff tracking: ingest pings from the mobile app, live positions for admins, daily trails. */
final class TrackingController extends Controller
{
    /** Mobile app posts one or a batch of position fixes. */
    public function ping(Request $request): JsonResponse
    {
        $data = $request->validate([
            'points' => 'required|array|min:1|max:200',
            'points.*.lat' => 'required|numeric|between:-90,90', 'points.*.lng' => 'required|numeric|between:-180,180',
            'points.*.accuracy' => 'nullable|numeric', 'points.*.speed' => 'nullable|numeric', 'points.*.battery' => 'nullable|integer|between:0,100',
            'points.*.recorded_at' => 'nullable|date', 'points.*.project_id' => 'nullable|exists:projects,id',
        ]);
        $emp = Hr::employeeFor($request->user());
        $todayProject = $emp ? DB::table('hr_attendance')->where('employee_id', $emp->id)->where('date', now()->toDateString())->value('project_id') : null;

        $rows = collect($data['points'])->map(function ($p) use ($request, $emp, $todayProject) {
            $at = isset($p['recorded_at']) ? Carbon::parse($p['recorded_at']) : now();

            return [
                'user_id' => $request->user()->id, 'employee_id' => $emp->id ?? null, 'project_id' => $p['project_id'] ?? $todayProject,
                'lat' => $p['lat'], 'lng' => $p['lng'], 'accuracy_m' => $p['accuracy'] ?? null,
                'speed_kmh' => isset($p['speed']) ? round($p['speed'] * 3.6, 1) : null, 'battery_pct' => $p['battery'] ?? null,
                'recorded_at' => $at->gt(now()) ? now() : $at,
            ];
        })->all();
        DB::table('hr_staff_locations')->insert($rows);

        return response()->json(['stored' => count($rows)], 201);
    }

    /** Latest known position for every visible tracked employee. */
    public function live(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless(Hr::isAdmin($user) || Hr::isProjectManager($user), 403, 'Only admins, HR, the CEO and project managers can view live staff locations.');
        $visible = Hr::visibleEmployeeIds($user);
        $withinHours = (int) $request->query('hours', 24);

        $latest = DB::table('hr_staff_locations')->where('recorded_at', '>=', now()->subHours($withinHours))->groupBy('user_id')->selectRaw('MAX(id) mid');
        $rows = DB::table('hr_staff_locations as l')->joinSub($latest, 'm', 'm.mid', '=', 'l.id')
            ->join('employees as e', 'e.id', '=', 'l.employee_id')->whereNull('e.deleted_at')->whereIn('e.status', ['active', 'on_notice'])
            ->leftJoin('hr_designations as g', 'g.id', '=', 'e.designation_id')
            ->leftJoin('hr_departments as d', 'd.id', '=', 'e.department_id')
            ->leftJoin('projects as p', 'p.id', '=', 'l.project_id')
            ->when($visible !== null, fn ($q) => $q->whereIn('e.id', $visible))
            ->when($request->query('project_id'), fn ($q, $v) => $q->where('l.project_id', $v))
            ->get(['l.id', 'l.user_id', 'l.employee_id', 'l.lat', 'l.lng', 'l.accuracy_m', 'l.speed_kmh', 'l.battery_pct', 'l.recorded_at', 'l.project_id',
                'e.name', 'e.employee_code', 'e.phone', 'e.is_field_staff', 'g.title as designation', 'd.name as department',
                'p.name as project', 'p.site_latitude', 'p.site_longitude', 'p.geofence_radius_m']);

        $today = DB::table('hr_attendance')->where('date', now()->toDateString())->get()->keyBy('employee_id');

        $staff = $rows->map(function ($r) use ($today) {
            $age = (int) Carbon::parse($r->recorded_at)->diffInMinutes(now());
            $geo = Hr::geofence($r->project_id ? (int) $r->project_id : null, (float) $r->lat, (float) $r->lng);
            $a = $today[$r->employee_id] ?? null;
            $duty = $a && $a->check_in_at ? ($a->check_out_at ? 'checked_out' : 'on_duty') : 'not_checked_in';

            return [
                'employee_id' => $r->employee_id, 'name' => $r->name, 'employee_code' => $r->employee_code, 'phone' => $r->phone,
                'designation' => $r->designation, 'department' => $r->department, 'is_field_staff' => (bool) $r->is_field_staff,
                'lat' => (float) $r->lat, 'lng' => (float) $r->lng, 'accuracy_m' => $r->accuracy_m, 'speed_kmh' => $r->speed_kmh, 'battery_pct' => $r->battery_pct,
                'recorded_at' => $r->recorded_at, 'minutes_ago' => $age,
                'presence' => $age <= 5 ? 'online' : ($age <= 30 ? 'idle' : 'offline'),
                'duty' => $duty, 'checked_in_at' => $a->check_in_at ?? null,
                'project_id' => $r->project_id, 'project' => $r->project, 'distance_from_site_m' => $geo['distance_m'], 'inside_geofence' => $geo['inside'],
            ];
        })->sortBy('name')->values();

        return response()->json(['data' => $staff, 'summary' => [
            'tracked' => $staff->count(), 'online' => $staff->where('presence', 'online')->count(), 'idle' => $staff->where('presence', 'idle')->count(),
            'offline' => $staff->where('presence', 'offline')->count(), 'on_duty' => $staff->where('duty', 'on_duty')->count(),
            'outside_geofence' => $staff->where('inside_geofence', false)->where('duty', 'on_duty')->count(),
        ], 'sites' => DB::table('projects')->whereNull('deleted_at')->whereNotNull('site_latitude')->get(['id', 'name', 'project_code', 'site_latitude', 'site_longitude', 'geofence_radius_m'])]);
    }

    /** One employee's movement trail for a day. */
    public function trail(Request $request, int $employeeId): JsonResponse
    {
        $user = $request->user();
        abort_unless(Hr::isAdmin($user) || Hr::isProjectManager($user), 403);
        $visible = Hr::visibleEmployeeIds($user);
        abort_if($visible !== null && ! in_array($employeeId, $visible, true), 403);

        $date = $request->query('date', now()->toDateString());
        $pts = DB::table('hr_staff_locations')->where('employee_id', $employeeId)->whereDate('recorded_at', $date)->orderBy('recorded_at')
            ->get(['lat', 'lng', 'accuracy_m', 'speed_kmh', 'battery_pct', 'recorded_at']);

        $km = 0.0;
        for ($i = 1; $i < $pts->count(); $i++) {
            $km += Hr::distanceM((float) $pts[$i - 1]->lat, (float) $pts[$i - 1]->lng, (float) $pts[$i]->lat, (float) $pts[$i]->lng) / 1000;
        }
        $att = DB::table('hr_attendance')->where('employee_id', $employeeId)->where('date', $date)->first();

        return response()->json(['data' => $pts, 'summary' => [
            'points' => $pts->count(), 'distance_km' => round($km, 2), 'first_seen' => $pts->first()->recorded_at ?? null, 'last_seen' => $pts->last()->recorded_at ?? null,
            'check_in_at' => $att->check_in_at ?? null, 'check_out_at' => $att->check_out_at ?? null,
        ], 'employee' => DB::table('employees')->where('id', $employeeId)->first(['id', 'name', 'employee_code'])]);
    }

    /** Set / update a project's site coordinates and geofence radius. */
    public function setSite(Request $request, int $projectId): JsonResponse
    {
        abort_unless(Hr::isAdmin($request->user()) || Hr::isProjectManager($request->user()), 403);
        $d = $request->validate(['site_latitude' => 'required|numeric|between:-90,90', 'site_longitude' => 'required|numeric|between:-180,180', 'geofence_radius_m' => 'nullable|integer|min:20|max:5000']);
        DB::table('projects')->where('id', $projectId)->update($d + ['updated_at' => now()]);

        return response()->json(['data' => DB::table('projects')->where('id', $projectId)->first(['id', 'name', 'site_latitude', 'site_longitude', 'geofence_radius_m'])]);
    }

    public function sites(): JsonResponse
    {
        return response()->json(['data' => DB::table('projects')->whereNull('deleted_at')->orderBy('name')->get(['id', 'project_code', 'name', 'status', 'site_address', 'site_latitude', 'site_longitude', 'geofence_radius_m'])]);
    }
}
