<?php

declare(strict_types=1);

use App\Modules\Company\Labour\Http\Controllers\AttendanceController;
use App\Modules\Company\Labour\Http\Controllers\DailyOutputController;
use App\Modules\Company\Labour\Http\Controllers\LabourerController;
use App\Modules\Company\Labour\Http\Controllers\SkillCategoryController;
use App\Modules\Company\Labour\Http\Controllers\WageController;
use Illuminate\Support\Facades\Route;
use App\Modules\Company\Labour\Http\Controllers\LabourTypeController;
use App\Modules\Company\Labour\Http\Controllers\LabourRateController;

/*
|--------------------------------------------------------------------------
| Labour Management Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/labour by LabourServiceProvider.
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    // Route::middleware('feature:LABOUR,LABOUR_REGISTRATION,LABOUR.LABOUR_REGISTRATION.view')
    //     ->get('/labourers', [LabourerController::class, 'index']);
    // Route::middleware('feature:LABOUR,LABOUR_REGISTRATION,LABOUR.LABOUR_REGISTRATION.create')
    //     ->post('/labourers', [LabourerController::class, 'store']);
    // Route::middleware('feature:LABOUR,LABOUR_REGISTRATION,LABOUR.LABOUR_REGISTRATION.view')
    //     ->get('/labourers/{labourer}', [LabourerController::class, 'show']);

    Route::middleware('feature:LABOUR,LABOUR_REGISTRATION,LABOUR.LABOUR_REGISTRATION.view')
        ->get('/skill-categories', [SkillCategoryController::class, 'index']);

    Route::middleware('feature:LABOUR,LABOUR_REGISTRATION,LABOUR.LABOUR_REGISTRATION.create')
        ->post('/skill-categories', [SkillCategoryController::class, 'store']);

    Route::middleware('feature:LABOUR,LABOUR_REGISTRATION,LABOUR.LABOUR_REGISTRATION.view')
        ->get('/skill-categories/{skill_category}', [SkillCategoryController::class, 'show']);

    Route::middleware('feature:LABOUR,LABOUR_REGISTRATION,LABOUR.LABOUR_REGISTRATION.create')
        ->patch('/skill-categories/{skill_category}', [SkillCategoryController::class, 'update']);

    Route::middleware('feature:LABOUR,LABOUR_REGISTRATION,LABOUR.LABOUR_REGISTRATION.view')
        ->delete('/skill-categories/{skill_category}', [SkillCategoryController::class, 'delete']);


    Route::middleware(
        'feature:LABOUR,LABOUR_REGISTRATION,LABOUR.LABOUR_REGISTRATION.view'
    )
        ->get(
            '/labour-types',
            [LabourTypeController::class, 'index']
        );

    Route::middleware(
        'feature:LABOUR,LABOUR_REGISTRATION,LABOUR.LABOUR_REGISTRATION.create'
    )
        ->post(
            '/labour-types',
            [LabourTypeController::class, 'store']
        );

    Route::middleware(
        'feature:LABOUR,LABOUR_REGISTRATION,LABOUR.LABOUR_REGISTRATION.view'
    )
        ->get(
            '/labour-types/{labour_type}',
            [LabourTypeController::class, 'show']
        );

    Route::middleware(
        'feature:LABOUR,LABOUR_REGISTRATION,LABOUR.LABOUR_REGISTRATION.create'
    )
        ->patch(
            '/labour-types/{labour_type}',
            [LabourTypeController::class, 'update']
        );

    Route::middleware(
        'feature:LABOUR,LABOUR_REGISTRATION,LABOUR.LABOUR_REGISTRATION.create'
    )
        ->delete(
            '/labour-types/{labour_type}',
            [LabourTypeController::class, 'delete']
        );

    Route::middleware(
        'feature:LABOUR,LABOUR_REGISTRATION,LABOUR.LABOUR_REGISTRATION.create'
    )
        ->patch(
            '/labour-types/{id}/restore',
            [LabourTypeController::class, 'restore']
        );


    Route::middleware('feature:LABOUR,LABOUR_RATE,LABOUR.LABOUR_RATE.view')
        ->get('/labour-rates', [LabourRateController::class, 'index']);

    Route::middleware('feature:LABOUR,LABOUR_RATE,LABOUR.LABOUR_RATE.create')
        ->post('/labour-rates', [LabourRateController::class, 'store']);

    Route::middleware('feature:LABOUR,LABOUR_RATE,LABOUR.LABOUR_RATE.view')
        ->get('/labour-rates/{labour_rate}', [LabourRateController::class, 'show']);

    Route::middleware('feature:LABOUR,LABOUR_RATE,LABOUR.LABOUR_RATE.create')
        ->patch('/labour-rates/{labour_rate}', [LabourRateController::class, 'update']);

    Route::middleware('feature:LABOUR,LABOUR_RATE,LABOUR.LABOUR_RATE.create')
        ->delete('/labour-rates/{labour_rate}', [LabourRateController::class, 'delete']);


        Route::get(
            'labourers',
            [LabourerController::class, 'index']
        );

        Route::post(
            'labourers',
            [LabourerController::class, 'store']
        );

        Route::get(
            'labourers/{id}',
            [LabourerController::class, 'show']
        );

        Route::patch(
            'labourers/{id}',
            [LabourerController::class, 'update']
        );

        Route::delete(
            'labourers/{id}',
            [LabourerController::class, 'destroy']
        );

        Route::patch(
            'labourers/{id}/restore',
            [LabourerController::class, 'restore']
        );


    Route::middleware('feature:LABOUR,ATTENDANCE_TRACKING,LABOUR.ATTENDANCE_TRACKING.create')
        ->post('/attendance', [AttendanceController::class, 'store']);

    Route::middleware('feature:LABOUR,PRODUCTIVITY_TRACKING,LABOUR.PRODUCTIVITY_TRACKING.create')
        ->post('/daily-output', [DailyOutputController::class, 'store']);

    Route::middleware('feature:LABOUR,PAYROLL_SUPPORT,LABOUR.PAYROLL_SUPPORT.create')
        ->post('/wages', [WageController::class, 'store']);
    Route::middleware('feature:LABOUR,PAYROLL_SUPPORT,LABOUR.PAYROLL_SUPPORT.edit')
        ->patch('/wages/{wage}/mark-paid', [WageController::class, 'markPaid']);
});
