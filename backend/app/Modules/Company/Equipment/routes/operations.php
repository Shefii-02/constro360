<?php

declare(strict_types=1);

use App\Modules\Company\Equipment\Http\Controllers\EquipmentOperationsController as Ops;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Equipment Operations, Maintenance & Cost Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/equipment-ops by EquipmentServiceProvider. Kept
| off /api/company/equipment so these paths can't collide with that file's
| /{equipmentAsset} wildcards.
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    Route::middleware('feature:EQUIPMENT,OPERATIONS_TRACKING,EQUIPMENT.OPERATIONS_TRACKING.view')->group(function () {
        Route::get('/fleet', [Ops::class, 'fleet']);
        Route::get('/usage-logs', [Ops::class, 'usageLogs']);
        Route::get('/fuel-logs', [Ops::class, 'fuelLogs']);
        Route::get('/equipment/{equipment}/operators', [Ops::class, 'operators']);
    });
    Route::middleware('feature:EQUIPMENT,OPERATIONS_TRACKING,EQUIPMENT.OPERATIONS_TRACKING.create')->group(function () {
        Route::patch('/equipment/{equipment}/details', [Ops::class, 'updateDetails']);
        Route::post('/equipment/{equipment}/operators', [Ops::class, 'assignOperator']);
        Route::post('/equipment/{equipment}/usage-logs', [Ops::class, 'logUsage']);
        Route::post('/equipment/{equipment}/fuel-logs', [Ops::class, 'logFuel']);
    });

    Route::middleware('feature:EQUIPMENT,MAINTENANCE_MANAGEMENT,EQUIPMENT.MAINTENANCE_MANAGEMENT.view')->group(function () {
        Route::get('/schedules', [Ops::class, 'schedules']);
        Route::get('/schedules/due', [Ops::class, 'due']);
        Route::get('/jobs', [Ops::class, 'jobs']);
    });
    Route::middleware('feature:EQUIPMENT,MAINTENANCE_MANAGEMENT,EQUIPMENT.MAINTENANCE_MANAGEMENT.create')->group(function () {
        Route::post('/equipment/{equipment}/schedules', [Ops::class, 'storeSchedule']);
        Route::post('/equipment/{equipment}/jobs', [Ops::class, 'raiseJob']);
        Route::patch('/jobs/{job}/start', [Ops::class, 'startJob']);
        Route::patch('/jobs/{job}/complete', [Ops::class, 'completeJob']);
    });

    Route::middleware('feature:EQUIPMENT,COST_MONITORING,EQUIPMENT.COST_MONITORING.view')
        ->get('/reports/utilization', [Ops::class, 'utilization']);
});
