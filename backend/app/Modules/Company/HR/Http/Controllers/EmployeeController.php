<?php

declare(strict_types=1);

namespace App\Modules\Company\HR\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Company\HR\Support\Hr;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class EmployeeController extends Controller
{
    private const FIELDS = [
        'user_id', 'name', 'email', 'phone', 'gender', 'date_of_birth', 'blood_group', 'join_date', 'probation_end_date', 'exit_date',
        'department_id', 'designation_id', 'manager_id', 'shift_id', 'employment_type', 'status', 'work_location', 'is_field_staff',
        'address', 'emergency_contact_name', 'emergency_contact_phone', 'pan', 'uan', 'bank_name', 'bank_account_no', 'bank_ifsc', 'notes',
    ];

    public function index(Request $request): JsonResponse
    {
        $visible = Hr::visibleEmployeeIds($request->user());
        $q = $this->base()
            ->when($visible !== null, fn ($b) => $b->whereIn('e.id', $visible))
            ->when($request->query('search'), fn ($b, $s) => $b->where(fn ($w) => $w->where('e.name', 'like', "%{$s}%")->orWhere('e.employee_code', 'like', "%{$s}%")->orWhere('e.email', 'like', "%{$s}%")->orWhere('e.phone', 'like', "%{$s}%")))
            ->when($request->query('department_id'), fn ($b, $v) => $b->where('e.department_id', $v))
            ->when($request->query('status'), fn ($b, $v) => $b->where('e.status', $v))
            ->when($request->query('field') !== null && $request->query('field') !== '', fn ($b) => $b->where('e.is_field_staff', $request->boolean('field')))
            ->orderBy('e.employee_code');

        $p = $q->paginate((int) $request->query('per_page', 25));

        return response()->json(['data' => $p->items(), 'meta' => ['current_page' => $p->currentPage(), 'last_page' => $p->lastPage(), 'per_page' => $p->perPage(), 'total' => $p->total()]]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $this->authorizeView($request->user(), $id);
        $e = $this->base()->where('e.id', $id)->first() ?? abort(404);
        $year = (int) now()->year;

        $leaveTypes = DB::table('hr_leave_types')->where('active', true)->get();
        $used = DB::table('hr_leave_requests')->where('employee_id', $id)->where('status', 'approved')->whereYear('from_date', $year)->groupBy('leave_type_id')->selectRaw('leave_type_id, SUM(days) d')->pluck('d', 'leave_type_id');
        $monthStart = now()->startOfMonth()->toDateString();
        $att = DB::table('hr_attendance')->where('employee_id', $id)->where('date', '>=', $monthStart)->get();

        return response()->json(['data' => (array) $e + [
            'manager' => $e->manager_id ? DB::table('employees')->where('id', $e->manager_id)->value('name') : null,
            'reports' => DB::table('employees')->whereNull('deleted_at')->where('manager_id', $id)->get(['id', 'employee_code', 'name']),
            'leave_balances' => $leaveTypes->map(fn ($t) => ['type' => $t->name, 'code' => $t->code, 'quota' => (float) $t->annual_quota, 'used' => (float) ($used[$t->id] ?? 0), 'balance' => (float) $t->annual_quota - (float) ($used[$t->id] ?? 0)])->values(),
            'attendance_this_month' => ['present' => $att->where('status', 'present')->count(), 'half_day' => $att->where('status', 'half_day')->count(), 'late' => $att->where('is_late', true)->count(), 'worked_hours' => round($att->sum('worked_minutes') / 60, 1)],
            'salary' => Hr::isAdmin($request->user()) ? DB::table('hr_salary_structures')->where('employee_id', $id)->orderByDesc('effective_from')->first() : null,
            'last_location' => DB::table('hr_staff_locations')->where('employee_id', $id)->orderByDesc('recorded_at')->first(['lat', 'lng', 'recorded_at', 'battery_pct']),
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $id = DB::table('employees')->insertGetId($data + ['employee_code' => Hr::nextCode(), 'shift_id' => $data['shift_id'] ?? DB::table('hr_shifts')->value('id'), 'created_at' => now(), 'updated_at' => now()]);

        return response()->json(['data' => $this->base()->where('e.id', $id)->first()], 201);
    }

    /** Create an employee profile from an existing login user (used by "link user"). */
    public function fromUser(Request $request, User $user): JsonResponse
    {
        if (Hr::employeeFor($user)) {
            abort(422, 'This user already has an employee profile.');
        }
        $id = DB::table('employees')->insertGetId([
            'user_id' => $user->id, 'employee_code' => Hr::nextCode(), 'name' => $user->name, 'email' => $user->email, 'phone' => $user->phone,
            'join_date' => now()->toDateString(), 'shift_id' => DB::table('hr_shifts')->value('id'), 'created_at' => now(), 'updated_at' => now(),
        ]);

        return response()->json(['data' => $this->base()->where('e.id', $id)->first()], 201);
    }

    /** Users who do not yet have an employee profile. */
    public function unlinkedUsers(): JsonResponse
    {
        return response()->json(['data' => DB::table('users')->whereNotIn('id', DB::table('employees')->whereNotNull('user_id')->pluck('user_id'))->get(['id', 'name', 'email'])]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        DB::table('employees')->where('id', $id)->whereNull('deleted_at')->firstOr(fn () => abort(404));
        $data = $this->validated($request, $id);
        if (isset($data['status']) && in_array($data['status'], ['resigned', 'terminated'], true) && empty($data['exit_date'])) {
            $data['exit_date'] = now()->toDateString();
        }
        DB::table('employees')->where('id', $id)->update($data + ['updated_at' => now()]);

        return response()->json(['data' => $this->base()->where('e.id', $id)->first()]);
    }

    public function destroy(int $id): JsonResponse
    {
        DB::table('employees')->where('id', $id)->update(['deleted_at' => now(), 'status' => 'inactive']);

        return response()->json(['message' => 'Employee removed.']);
    }

    public function saveSalary(Request $request, int $id): JsonResponse
    {
        $d = $request->validate([
            'basic' => 'required|numeric|min:0', 'hra' => 'nullable|numeric|min:0', 'allowances' => 'nullable|numeric|min:0',
            'pf_percent' => 'nullable|numeric|min:0|max:100', 'professional_tax' => 'nullable|numeric|min:0', 'tds' => 'nullable|numeric|min:0',
            'overtime_rate_multiplier' => 'nullable|numeric|min:1|max:5', 'effective_from' => 'nullable|date',
        ]);
        DB::table('hr_salary_structures')->insert($d + ['employee_id' => $id, 'effective_from' => $d['effective_from'] ?? now()->toDateString(), 'created_at' => now(), 'updated_at' => now()]);

        return response()->json(['data' => DB::table('hr_salary_structures')->where('employee_id', $id)->orderByDesc('id')->first()], 201);
    }

    /** Org tree rows: id, name, designation, manager_id. */
    public function orgChart(): JsonResponse
    {
        return response()->json(['data' => $this->base()->where('e.status', 'active')->get(['e.id', 'e.name', 'e.manager_id', 'e.employee_code', 'd.name as department', 'g.title as designation'])]);
    }

    private function base()
    {
        return DB::table('employees as e')->whereNull('e.deleted_at')
            ->leftJoin('hr_departments as d', 'd.id', '=', 'e.department_id')
            ->leftJoin('hr_designations as g', 'g.id', '=', 'e.designation_id')
            ->leftJoin('hr_shifts as s', 's.id', '=', 'e.shift_id')
            ->select('e.*', 'd.name as department', 'g.title as designation', 's.name as shift');
    }

    private function authorizeView(User $user, int $id): void
    {
        $visible = Hr::visibleEmployeeIds($user);
        abort_if($visible !== null && ! in_array($id, $visible, true), 403, 'You cannot view this employee.');
    }

    private function validated(Request $request, ?int $id = null): array
    {
        $req = $id ? 'sometimes' : 'required';
        $request->merge(\App\Support\Formats::normalize($request->all(), ['pan', 'bank_ifsc']));
        $data = $request->validate([
            'user_id' => ['nullable', 'exists:users,id', \Illuminate\Validation\Rule::unique('employees', 'user_id')->ignore($id)],
            'name' => [$req, 'string', 'max:150'], 'email' => ['nullable', 'email', 'max:150', \Illuminate\Validation\Rule::unique('employees', 'email')->ignore($id)->whereNull('deleted_at')],
            'phone' => ['nullable', 'regex:'.\App\Support\Formats::PHONE],
            'gender' => 'nullable|in:male,female,other', 'date_of_birth' => 'nullable|date|before:today', 'blood_group' => 'nullable|string|max:5',
            'join_date' => 'nullable|date', 'probation_end_date' => 'nullable|date', 'exit_date' => 'nullable|date|after_or_equal:join_date',
            'department_id' => 'nullable|exists:hr_departments,id', 'designation_id' => 'nullable|exists:hr_designations,id',
            'manager_id' => 'nullable|exists:employees,id', 'shift_id' => 'nullable|exists:hr_shifts,id',
            'employment_type' => 'sometimes|in:full_time,contract,intern,consultant', 'status' => 'sometimes|in:active,on_notice,resigned,terminated,inactive',
            'work_location' => 'nullable|string|max:150', 'is_field_staff' => 'sometimes|boolean', 'address' => 'nullable|string',
            'emergency_contact_name' => 'nullable|string|max:120', 'emergency_contact_phone' => ['nullable', 'regex:'.\App\Support\Formats::PHONE],
            'pan' => ['nullable', 'regex:'.\App\Support\Formats::PAN], 'uan' => 'nullable|string|max:20', 'bank_name' => 'nullable|string|max:100',
            'bank_account_no' => 'nullable|string|max:30', 'bank_ifsc' => ['nullable', 'regex:'.\App\Support\Formats::IFSC], 'notes' => 'nullable|string',
        ]);
        if ($id && isset($data['manager_id']) && (int) $data['manager_id'] === $id) {
            abort(422, 'An employee cannot be their own manager.');
        }

        return array_intersect_key($data, array_flip(self::FIELDS));
    }
}
