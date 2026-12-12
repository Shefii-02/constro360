<?php

declare(strict_types=1);

namespace App\Modules\Company\HR\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\HR\Support\Hr;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class PerformanceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $visible = Hr::visibleEmployeeIds($request->user());

        return response()->json(['data' => DB::table('hr_performance_reviews as r')->join('employees as e', 'e.id', '=', 'r.employee_id')->leftJoin('users as u', 'u.id', '=', 'r.reviewer_id')
            ->when($visible !== null, fn ($q) => $q->whereIn('r.employee_id', $visible))
            ->when($request->query('employee_id'), fn ($q, $v) => $q->where('r.employee_id', $v))
            ->orderByDesc('r.id')->get(['r.*', 'e.name as employee', 'e.employee_code', 'u.name as reviewer'])]);
    }

    public function save(Request $request, ?int $id = null): JsonResponse
    {
        $req = $id ? 'sometimes' : 'required';
        $d = $request->validate(['employee_id' => "$req|exists:employees,id", 'period' => "$req|string|max:30", 'rating' => 'nullable|numeric|between:0,5',
            'goals' => 'nullable|string', 'strengths' => 'nullable|string', 'improvements' => 'nullable|string', 'status' => 'sometimes|in:draft,submitted,acknowledged']);
        $visible = Hr::visibleEmployeeIds($request->user());
        abort_if($visible !== null && isset($d['employee_id']) && ! in_array((int) $d['employee_id'], $visible, true), 403);
        if ($id) {
            DB::table('hr_performance_reviews')->where('id', $id)->update($d + ['updated_at' => now()]);
        } else {
            $id = DB::table('hr_performance_reviews')->insertGetId($d + ['reviewer_id' => $request->user()->id, 'created_at' => now(), 'updated_at' => now()]);
        }

        return response()->json(['data' => DB::table('hr_performance_reviews')->find($id)], $request->isMethod('post') ? 201 : 200);
    }

    public function destroy(int $id): JsonResponse
    {
        DB::table('hr_performance_reviews')->where('id', $id)->delete();

        return response()->json(['message' => 'Deleted.']);
    }
}
