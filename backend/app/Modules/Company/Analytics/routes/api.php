<?php

declare(strict_types=1);

use App\Modules\Company\Analytics\Http\Controllers\InventoryAnalyticsController;
use App\Modules\Company\Analytics\Http\Controllers\ProjectAnalyticsController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Advanced Analytics Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/analytics by AnalyticsServiceProvider.
| All routes are nested under /projects/{project}/... so there's no bare
| /{project} wildcard at the root — avoids the static-vs-wildcard
| collision risk called out in Project Execution's routes file.
*/

Route::middleware(['api', 'auth:sanctum'])->prefix('projects/{project}')->group(function () {

    Route::middleware('feature:ANALYTICS,PROJECT_ANALYTICS,ANALYTICS.PROJECT_ANALYTICS.view')
        ->get('/progress', [ProjectAnalyticsController::class, 'progress']);
    Route::middleware('feature:ANALYTICS,PROJECT_ANALYTICS,ANALYTICS.PROJECT_ANALYTICS.view')
        ->get('/budget-vs-actual', [ProjectAnalyticsController::class, 'budgetVsActual']);
    Route::middleware('feature:ANALYTICS,PROJECT_ANALYTICS,ANALYTICS.PROJECT_ANALYTICS.view')
        ->get('/resource-utilization', [ProjectAnalyticsController::class, 'resourceUtilization']);

    Route::middleware('feature:ANALYTICS,INVENTORY_ANALYTICS,ANALYTICS.INVENTORY_ANALYTICS.view')
        ->get('/inventory-turnover', [InventoryAnalyticsController::class, 'turnover']);
    Route::middleware('feature:ANALYTICS,INVENTORY_ANALYTICS,ANALYTICS.INVENTORY_ANALYTICS.view')
        ->get('/reorder-alerts', [InventoryAnalyticsController::class, 'reorderAlerts']);
    Route::middleware('feature:ANALYTICS,INVENTORY_ANALYTICS,ANALYTICS.INVENTORY_ANALYTICS.view')
        ->get('/slow-moving-stock', [InventoryAnalyticsController::class, 'slowMoving']);
});
