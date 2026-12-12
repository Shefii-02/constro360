<?php

declare(strict_types=1);

namespace App\Modules\Company\HR\Support;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/** Shared helpers for the HR module: role checks, employee lookup, geo maths, working-day maths. */
final class Hr
{
    /** Roles that may see every employee's data and live locations. */
    private const ADMIN_ROLES = ['Super Admin', 'CEO', 'HR Manager'];

    public static function roles(User $user): array
    {
        return $user->roles()->pluck('name')->all();
    }

    public static function isAdmin(User $user): bool
    {
        return (bool) array_intersect(self::roles($user), self::ADMIN_ROLES);
    }

    public static function isProjectManager(User $user): bool
    {
        return in_array('Project Manager', self::roles($user), true);
    }

    /** Admins see everyone; a Project Manager sees staff on their projects; others see only themselves. */
    public static function visibleEmployeeIds(User $user): ?array
    {
        if (self::isAdmin($user)) {
            return null; // unrestricted
        }
        $own = self::employeeFor($user)?->id;
        $ids = $own ? [$own] : [];
        if (self::isProjectManager($user)) {
            $projectIds = self::managedProjectIds($user);
            $team = DB::table('project_teams')->whereIn('project_id', $projectIds)->pluck('user_id');
            $viaTeam = DB::table('employees')->whereIn('user_id', $team)->pluck('id')->all();
            $viaSite = DB::table('hr_attendance')->whereIn('project_id', $projectIds)->whereDate('date', '>=', now()->subDays(30))->pluck('employee_id')->all();
            $reports = $own ? DB::table('employees')->where('manager_id', $own)->pluck('id')->all() : [];
            $ids = array_values(array_unique(array_merge($ids, $viaTeam, $viaSite, $reports)));
        }

        return $ids;
    }

    public static function managedProjectIds(User $user): array
    {
        return DB::table('projects')->whereNull('deleted_at')->where('project_manager_id', $user->id)->pluck('id')
            ->merge(DB::table('project_teams')->where('user_id', $user->id)->pluck('project_id'))->unique()->values()->all();
    }

    public static function employeeFor(User $user): ?object
    {
        return DB::table('employees')->whereNull('deleted_at')->where('user_id', $user->id)->first();
    }

    public static function nextCode(): string
    {
        $max = (int) DB::table('employees')->max('id');

        return sprintf('EMP-%04d', $max + 1);
    }

    /** Great-circle distance in metres. */
    public static function distanceM(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $r = 6371000.0;
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

        return $r * 2 * atan2(sqrt($a), sqrt(1 - $a));
    }

    /** Distance to a project's site + whether it is inside the project's geofence (null when the site has no coordinates). */
    public static function geofence(?int $projectId, float $lat, float $lng): array
    {
        $p = $projectId ? DB::table('projects')->where('id', $projectId)->first(['site_latitude', 'site_longitude', 'geofence_radius_m']) : null;
        if (! $p || $p->site_latitude === null || $p->site_longitude === null) {
            return ['distance_m' => null, 'inside' => null];
        }
        $d = (int) round(self::distanceM($lat, $lng, (float) $p->site_latitude, (float) $p->site_longitude));

        return ['distance_m' => $d, 'inside' => $d <= (int) $p->geofence_radius_m];
    }

    /** @return array<string,string> date => holiday name for the month. */
    public static function holidays(string $month): array
    {
        return DB::table('hr_holidays')->where('optional', false)->where('holiday_date', 'like', "{$month}-%")->pluck('name', 'holiday_date')->all();
    }

    /** Working days in a month = calendar days − Sundays − holidays. */
    public static function workingDays(string $month): float
    {
        $start = Carbon::parse("{$month}-01");
        $hol = self::holidays($month);
        $n = 0;
        for ($d = $start->copy(); $d->month === $start->month; $d->addDay()) {
            if (! $d->isSunday() && ! isset($hol[$d->toDateString()])) {
                $n++;
            }
        }

        return (float) $n;
    }
}
