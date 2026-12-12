<?php

declare(strict_types=1);

namespace App\Modules\Company\HR\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\HR\Support\Hr;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class RecruitmentController extends Controller
{
    public function openings(Request $request): JsonResponse
    {
        $rows = DB::table('hr_job_openings as j')->whereNull('j.deleted_at')->leftJoin('hr_departments as d', 'd.id', '=', 'j.department_id')
            ->when($request->query('status'), fn ($q, $v) => $q->where('j.status', $v))->orderByDesc('j.id')->get(['j.*', 'd.name as department']);
        $stages = DB::table('hr_candidates')->whereNull('deleted_at')->groupBy('job_opening_id', 'stage')->selectRaw('job_opening_id, stage, COUNT(*) c')->get()->groupBy('job_opening_id');

        return response()->json(['data' => $rows->map(fn ($j) => (array) $j + ['pipeline' => ($stages[$j->id] ?? collect())->pluck('c', 'stage'), 'candidates' => ($stages[$j->id] ?? collect())->sum('c')])]);
    }

    public function saveOpening(Request $request, ?int $id = null): JsonResponse
    {
        $req = $id ? 'sometimes' : 'required';
        $d = $request->validate(['title' => "$req|string|max:150", 'department_id' => 'nullable|exists:hr_departments,id', 'location' => 'nullable|string|max:120', 'positions' => 'nullable|integer|min:1',
            'experience' => 'nullable|string|max:60', 'description' => 'nullable|string', 'status' => 'sometimes|in:open,on_hold,closed']);
        if ($id) {
            DB::table('hr_job_openings')->where('id', $id)->update($d + ['updated_at' => now()]);
        } else {
            $id = DB::table('hr_job_openings')->insertGetId($d + ['posted_on' => now()->toDateString(), 'created_at' => now(), 'updated_at' => now()]);
        }

        return response()->json(['data' => DB::table('hr_job_openings')->find($id)], $request->isMethod('post') ? 201 : 200);
    }

    public function deleteOpening(int $id): JsonResponse
    {
        DB::table('hr_job_openings')->where('id', $id)->update(['deleted_at' => now()]);

        return response()->json(['message' => 'Deleted.']);
    }

    public function candidates(Request $request): JsonResponse
    {
        return response()->json(['data' => DB::table('hr_candidates as c')->whereNull('c.deleted_at')->join('hr_job_openings as j', 'j.id', '=', 'c.job_opening_id')
            ->when($request->query('job_opening_id'), fn ($q, $v) => $q->where('c.job_opening_id', $v))
            ->when($request->query('stage'), fn ($q, $v) => $q->where('c.stage', $v))
            ->orderByDesc('c.id')->get(['c.*', 'j.title as opening'])]);
    }

    public function saveCandidate(Request $request, ?int $id = null): JsonResponse
    {
        $req = $id ? 'sometimes' : 'required';
        $d = $request->validate(['job_opening_id' => "$req|exists:hr_job_openings,id", 'name' => "$req|string|max:150", 'email' => 'nullable|email|max:150', 'phone' => 'nullable|string|max:30',
            'source' => 'nullable|string|max:80', 'experience_years' => 'nullable|numeric|min:0', 'expected_ctc' => 'nullable|numeric|min:0',
            'stage' => 'sometimes|in:applied,screening,interview,offer,hired,rejected', 'rating' => 'nullable|integer|between:1,5', 'notes' => 'nullable|string']);
        if ($id) {
            DB::table('hr_candidates')->where('id', $id)->update($d + ['updated_at' => now()]);
        } else {
            $id = DB::table('hr_candidates')->insertGetId($d + ['created_at' => now(), 'updated_at' => now()]);
        }

        return response()->json(['data' => DB::table('hr_candidates')->find($id)], $request->isMethod('post') ? 201 : 200);
    }

    public function deleteCandidate(int $id): JsonResponse
    {
        DB::table('hr_candidates')->where('id', $id)->update(['deleted_at' => now()]);

        return response()->json(['message' => 'Deleted.']);
    }

    /** Turn a candidate into an employee record and mark them hired. */
    public function hire(Request $request, int $id): JsonResponse
    {
        $c = DB::table('hr_candidates')->where('id', $id)->first() ?? abort(404);
        abort_if($c->stage === 'hired', 422, 'Candidate is already hired.');
        $d = $request->validate(['join_date' => 'required|date', 'designation_id' => 'nullable|exists:hr_designations,id', 'basic' => 'nullable|numeric|min:0']);
        $job = DB::table('hr_job_openings')->find($c->job_opening_id);

        $empId = DB::transaction(function () use ($c, $d, $job, $id) {
            $empId = DB::table('employees')->insertGetId([
                'employee_code' => Hr::nextCode(), 'name' => $c->name, 'email' => $c->email, 'phone' => $c->phone, 'join_date' => $d['join_date'],
                'department_id' => $job->department_id, 'designation_id' => $d['designation_id'] ?? null, 'shift_id' => DB::table('hr_shifts')->value('id'),
                'created_at' => now(), 'updated_at' => now(),
            ]);
            if (! empty($d['basic'])) {
                DB::table('hr_salary_structures')->insert(['employee_id' => $empId, 'basic' => $d['basic'], 'effective_from' => $d['join_date'], 'created_at' => now(), 'updated_at' => now()]);
            }
            DB::table('hr_candidates')->where('id', $id)->update(['stage' => 'hired', 'updated_at' => now()]);

            return $empId;
        });

        return response()->json(['employee_id' => $empId], 201);
    }
}
