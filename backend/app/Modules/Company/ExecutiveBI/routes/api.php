<?php

declare(strict_types=1);

use App\Modules\Company\ExecutiveBI\Http\Controllers\AiAlertController;
use App\Modules\Company\ExecutiveBI\Http\Controllers\DashboardController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Executive BI & Analytics Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/executive-bi by ExecutiveBIServiceProvider.
| Company-wide dashboards — no /{project} scoping anywhere here, which is
| the point of this module vs. Module 13's per-project analytics.
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    // Personal landing page — sections are gated per enabled module inside the service.
    Route::get('/dashboard/home', [DashboardController::class, 'home']);
    Route::get('/dashboard/site-engineer', [DashboardController::class, 'siteEngineer']);
    Route::get('/dashboard/project-manager', [DashboardController::class, 'projectManager']);

    Route::middleware('feature:EXECUTIVE_BI,CEO_DASHBOARD,EXECUTIVE_BI.CEO_DASHBOARD.view')
        ->get('/dashboard/ceo', [DashboardController::class, 'ceo']);
    Route::middleware('feature:EXECUTIVE_BI,CEO_DASHBOARD,EXECUTIVE_BI.CEO_DASHBOARD.view')
        ->get('/dashboard/overview', [DashboardController::class, 'overview']);
    Route::middleware('feature:EXECUTIVE_BI,CFO_DASHBOARD,EXECUTIVE_BI.CFO_DASHBOARD.view')
        ->get('/dashboard/cfo', [DashboardController::class, 'cfo']);
    Route::middleware('feature:EXECUTIVE_BI,OPERATIONS_DASHBOARD,EXECUTIVE_BI.OPERATIONS_DASHBOARD.view')
        ->get('/dashboard/operations', [DashboardController::class, 'operations']);

    Route::middleware('feature:EXECUTIVE_BI,AI_DASHBOARD,EXECUTIVE_BI.AI_DASHBOARD.view')
        ->get('/alerts', [AiAlertController::class, 'index']);
    Route::middleware('feature:EXECUTIVE_BI,AI_DASHBOARD,EXECUTIVE_BI.AI_DASHBOARD.create')
        ->post('/alerts', [AiAlertController::class, 'store']);
    Route::middleware('feature:EXECUTIVE_BI,AI_DASHBOARD,EXECUTIVE_BI.AI_DASHBOARD.edit')
        ->patch('/alerts/{aiAlert}/resolve', [AiAlertController::class, 'resolve']);
});
