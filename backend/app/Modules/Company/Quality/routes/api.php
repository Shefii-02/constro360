<?php

declare(strict_types=1);

use App\Modules\Company\Quality\Http\Controllers\ChecklistController;
use App\Modules\Company\Quality\Http\Controllers\InspectionHubController;
use App\Modules\Company\Quality\Http\Controllers\NcrHubController;
use App\Modules\Company\Quality\Http\Controllers\QualityDashboardController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Quality Management — mounted at /api/company/quality
|--------------------------------------------------------------------------
*/

Route::middleware(['api', 'auth:sanctum', 'feature:QUALITY'])->group(function () {
    Route::get('/meta', [QualityDashboardController::class, 'meta']);
    Route::get('/dashboard', [QualityDashboardController::class, 'dashboard']);
    Route::get('/report', [QualityDashboardController::class, 'report']);

    Route::get('/checklists', [ChecklistController::class, 'index']);
    Route::post('/checklists', [ChecklistController::class, 'store']);
    Route::get('/checklists/{id}', [ChecklistController::class, 'show'])->whereNumber('id');
    Route::put('/checklists/{id}', [ChecklistController::class, 'update'])->whereNumber('id');
    Route::delete('/checklists/{id}', [ChecklistController::class, 'destroy'])->whereNumber('id');

    Route::get('/inspections', [InspectionHubController::class, 'index']);
    Route::post('/inspections', [InspectionHubController::class, 'store']);
    Route::get('/inspections/{id}', [InspectionHubController::class, 'show'])->whereNumber('id');
    Route::put('/inspections/{id}', [InspectionHubController::class, 'update'])->whereNumber('id');
    Route::delete('/inspections/{id}', [InspectionHubController::class, 'destroy'])->whereNumber('id');
    Route::patch('/inspections/{id}/complete', [InspectionHubController::class, 'complete'])->whereNumber('id');

    Route::get('/ncrs', [NcrHubController::class, 'index']);
    Route::post('/ncrs', [NcrHubController::class, 'store']);
    Route::get('/ncrs/{id}', [NcrHubController::class, 'show'])->whereNumber('id');
    Route::put('/ncrs/{id}', [NcrHubController::class, 'update'])->whereNumber('id');
    Route::delete('/ncrs/{id}', [NcrHubController::class, 'destroy'])->whereNumber('id');
    Route::post('/ncrs/{id}/transition', [NcrHubController::class, 'transition'])->whereNumber('id');
    Route::post('/ncrs/{id}/corrective-actions', [NcrHubController::class, 'addAction'])->whereNumber('id');
    Route::patch('/corrective-actions/{actionId}/complete', [NcrHubController::class, 'completeAction'])->whereNumber('actionId');
    Route::delete('/corrective-actions/{actionId}', [NcrHubController::class, 'deleteAction'])->whereNumber('actionId');
});
