<?php

declare(strict_types=1);

namespace App\Modules\Company\HR\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Small master tables: departments, designations, shifts, leave types, holidays. */
final class LookupController extends Controller
{
    private const TABLES = [
        'departments' => ['table' => 'hr_departments', 'soft' => true, 'rules' => ['name' => 'required|string|max:120', 'code' => 'required|string|max:20', 'description' => 'nullable|string', 'head_employee_id' => 'nullable|exists:employees,id']],
        'designations' => ['table' => 'hr_designations', 'soft' => true, 'rules' => ['title' => 'required|string|max:120', 'department_id' => 'nullable|exists:hr_departments,id', 'level' => 'nullable|integer|min:1|max:10']],
        'shifts' => ['table' => 'hr_shifts', 'soft' => false, 'rules' => ['name' => 'required|string|max:80', 'start_time' => 'required|date_format:H:i', 'end_time' => 'required|date_format:H:i', 'grace_minutes' => 'nullable|integer|min:0', 'min_full_day_minutes' => 'nullable|integer|min:0', 'min_half_day_minutes' => 'nullable|integer|min:0']],
        'leave-types' => ['table' => 'hr_leave_types', 'soft' => false, 'rules' => ['name' => 'required|string|max:80', 'code' => 'required|string|max:10', 'annual_quota' => 'nullable|numeric|min:0', 'is_paid' => 'boolean', 'carry_forward' => 'boolean', 'active' => 'boolean']],
        'holidays' => ['table' => 'hr_holidays', 'soft' => false, 'rules' => ['holiday_date' => 'required|date', 'name' => 'required|string|max:120', 'optional' => 'boolean']],
    ];

    public function index(string $kind): JsonResponse
    {
        $c = $this->cfg($kind);
        $q = DB::table($c['table']);
        if ($c['soft']) {
            $q->whereNull('deleted_at');
        }
        $q->orderBy($kind === 'holidays' ? 'holiday_date' : ($kind === 'designations' ? 'title' : 'id'));

        $rows = $q->get();
        if ($kind === 'departments') {
            $counts = DB::table('employees')->whereNull('deleted_at')->whereIn('status', ['active', 'on_notice'])->groupBy('department_id')->selectRaw('department_id, COUNT(*) c')->pluck('c', 'department_id');
            $rows = $rows->map(fn ($r) => (array) $r + ['employees' => (int) ($counts[$r->id] ?? 0)]);
        }

        return response()->json(['data' => $rows]);
    }

    public function store(Request $request, string $kind): JsonResponse
    {
        $c = $this->cfg($kind);
        $data = $request->validate($this->withUnique($kind, $c['rules'], null), $this->messages());
        $id = DB::table($c['table'])->insertGetId($data + $this->stamps($kind, true));

        return response()->json(['data' => DB::table($c['table'])->find($id)], 201);
    }

    public function update(Request $request, string $kind, int $id): JsonResponse
    {
        $c = $this->cfg($kind);
        $rules = array_map(fn ($r) => str_replace('required', 'sometimes', $r), $c['rules']);
        $data = $request->validate($this->withUnique($kind, $rules, $id), $this->messages());
        DB::table($c['table'])->where('id', $id)->update($data + ['updated_at' => now()]);

        return response()->json(['data' => DB::table($c['table'])->find($id)]);
    }

    public function destroy(string $kind, int $id): JsonResponse
    {
        $c = $this->cfg($kind);
        if ($kind === 'departments' && DB::table('employees')->whereNull('deleted_at')->where('department_id', $id)->exists()) {
            abort(422, 'Department still has employees.');
        }
        $c['soft'] ? DB::table($c['table'])->where('id', $id)->update(['deleted_at' => now()]) : DB::table($c['table'])->where('id', $id)->delete();

        return response()->json(['message' => 'Deleted.']);
    }

    /** Friendly "already exists" errors instead of a database failure on duplicate keys. */
    private function withUnique(string $kind, array $rules, ?int $ignoreId): array
    {
        $unique = match ($kind) {
            'holidays' => ['holiday_date', 'hr_holidays'],
            'departments' => ['code', 'hr_departments'],
            'leave-types' => ['code', 'hr_leave_types'],
            default => null,
        };
        if ($unique) {
            [$col, $table] = $unique;
            $existing = $rules[$col];
            $rules[$col] = array_merge(is_array($existing) ? $existing : explode('|', $existing), [\Illuminate\Validation\Rule::unique($table, $col)->ignore($ignoreId)]);
        }

        return $rules;
    }

    private function messages(): array
    {
        return [
            'holiday_date.unique' => 'A holiday already exists on this date.',
            'code.unique' => 'This code is already in use.',
        ];
    }

    private function cfg(string $kind): array
    {
        return self::TABLES[$kind] ?? abort(404);
    }

    private function stamps(string $kind, bool $create): array
    {
        return ['created_at' => now(), 'updated_at' => now()];
    }
}
