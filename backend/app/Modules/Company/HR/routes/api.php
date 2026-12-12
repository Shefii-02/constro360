<?php

declare(strict_types=1);

use App\Modules\Company\HR\Http\Controllers\AttendanceController;
use App\Modules\Company\HR\Http\Controllers\EmployeeController;
use App\Modules\Company\HR\Http\Controllers\HrDashboardController;
use App\Modules\Company\HR\Http\Controllers\LeaveController;
use App\Modules\Company\HR\Http\Controllers\LookupController;
use App\Modules\Company\HR\Http\Controllers\PayrollController;
use App\Modules\Company\HR\Http\Controllers\PerformanceController;
use App\Modules\Company\HR\Http\Controllers\RecruitmentController;
use App\Modules\Company\HR\Http\Controllers\TrackingController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| HR & Staff Tracking Module Routes — mounted at /api/company/hr
|--------------------------------------------------------------------------
| `hr.admin` = Super Admin / CEO / HR Manager. Self-service routes (my
| attendance, leave, payslips, GPS pings) are open to any signed-in user of an
| HR-enabled company.
*/

Route::middleware(['api', 'auth:sanctum', 'feature:HR'])->group(function () {

    // ---- self service (any user)
    Route::get('/attendance/me', [AttendanceController::class, 'me']);
    Route::post('/attendance/check-in', [AttendanceController::class, 'checkIn']);
    Route::post('/attendance/check-out', [AttendanceController::class, 'checkOut']);
    Route::post('/tracking/ping', [TrackingController::class, 'ping']);
    Route::get('/leave/balances', [LeaveController::class, 'balances']);
    Route::get('/leave/requests', [LeaveController::class, 'index']);
    Route::post('/leave/requests', [LeaveController::class, 'apply']);
    Route::patch('/leave/requests/{id}/decide', [LeaveController::class, 'decide']);
    Route::patch('/leave/requests/{id}/cancel', [LeaveController::class, 'cancel']);
    Route::get('/leave/calendar', [LeaveController::class, 'calendar']);
    Route::get('/payslips/mine', [PayrollController::class, 'mine']);
    Route::get('/lookups/{kind}', [LookupController::class, 'index'])->whereIn('kind', ['departments', 'designations', 'shifts', 'leave-types', 'holidays']);

    // ---- visibility-scoped (admin sees all, PM sees their teams, others only themselves)
    Route::get('/employees', [EmployeeController::class, 'index']);
    Route::get('/employees/org-chart', [EmployeeController::class, 'orgChart']);
    Route::get('/employees/{id}', [EmployeeController::class, 'show'])->whereNumber('id');
    Route::get('/attendance/board', [AttendanceController::class, 'board']);
    Route::get('/attendance/summary', [AttendanceController::class, 'summary']);
    Route::get('/attendance/history/{employeeId}', [AttendanceController::class, 'history']);
    Route::get('/performance/reviews', [PerformanceController::class, 'index']);
    Route::post('/performance/reviews', [PerformanceController::class, 'save']);
    Route::put('/performance/reviews/{id}', [PerformanceController::class, 'save']);

    // ---- live tracking (admins + project managers; controller enforces)
    Route::get('/tracking/live', [TrackingController::class, 'live']);
    Route::get('/tracking/trail/{employeeId}', [TrackingController::class, 'trail']);
    Route::get('/tracking/sites', [TrackingController::class, 'sites']);
    Route::patch('/tracking/sites/{projectId}', [TrackingController::class, 'setSite']);

    // ---- HR admin only
    Route::middleware('hr.admin')->group(function () {
        Route::get('/dashboard', [HrDashboardController::class, 'summary']);
        Route::post('/employees', [EmployeeController::class, 'store']);
        Route::get('/employees-unlinked-users', [EmployeeController::class, 'unlinkedUsers']);
        Route::post('/employees/from-user/{user}', [EmployeeController::class, 'fromUser']);
        Route::put('/employees/{id}', [EmployeeController::class, 'update'])->whereNumber('id');
        Route::delete('/employees/{id}', [EmployeeController::class, 'destroy'])->whereNumber('id');
        Route::post('/employees/{id}/salary', [EmployeeController::class, 'saveSalary'])->whereNumber('id');

        Route::post('/lookups/{kind}', [LookupController::class, 'store'])->whereIn('kind', ['departments', 'designations', 'shifts', 'leave-types', 'holidays']);
        Route::put('/lookups/{kind}/{id}', [LookupController::class, 'update'])->whereIn('kind', ['departments', 'designations', 'shifts', 'leave-types', 'holidays']);
        Route::delete('/lookups/{kind}/{id}', [LookupController::class, 'destroy'])->whereIn('kind', ['departments', 'designations', 'shifts', 'leave-types', 'holidays']);

        Route::post('/attendance/manual', [AttendanceController::class, 'manual']);

        Route::get('/payroll/runs', [PayrollController::class, 'runs']);
        Route::get('/payroll/runs/{id}', [PayrollController::class, 'show']);
        Route::post('/payroll/runs', [PayrollController::class, 'generate']);
        Route::patch('/payroll/runs/{id}/finalize', [PayrollController::class, 'finalize']);
        Route::patch('/payroll/runs/{id}/pay', [PayrollController::class, 'markPaid']);

        Route::get('/recruitment/openings', [RecruitmentController::class, 'openings']);
        Route::post('/recruitment/openings', [RecruitmentController::class, 'saveOpening']);
        Route::put('/recruitment/openings/{id}', [RecruitmentController::class, 'saveOpening']);
        Route::delete('/recruitment/openings/{id}', [RecruitmentController::class, 'deleteOpening']);
        Route::get('/recruitment/candidates', [RecruitmentController::class, 'candidates']);
        Route::post('/recruitment/candidates', [RecruitmentController::class, 'saveCandidate']);
        Route::put('/recruitment/candidates/{id}', [RecruitmentController::class, 'saveCandidate']);
        Route::delete('/recruitment/candidates/{id}', [RecruitmentController::class, 'deleteCandidate']);
        Route::post('/recruitment/candidates/{id}/hire', [RecruitmentController::class, 'hire']);

        Route::delete('/performance/reviews/{id}', [PerformanceController::class, 'destroy']);
    });
});
