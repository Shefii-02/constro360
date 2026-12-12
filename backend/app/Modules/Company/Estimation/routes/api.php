<?php

declare(strict_types=1);

use App\Modules\Company\Estimation\Http\Controllers\BoqController;
use App\Modules\Company\Estimation\Http\Controllers\EstimateController;
use App\Modules\Company\Estimation\Http\Controllers\BoqItemMasterController;
use App\Modules\Company\Estimation\Http\Controllers\BudgetController;
use App\Modules\Company\Estimation\Http\Controllers\RateAnalysisController;
use App\Modules\Company\Estimation\Http\Controllers\VendorRateComparisonController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Estimation & BOQ Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/estimation by EstimationServiceProvider.
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    // BOQ item master (static paths before /{id}).
    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.BOQ_PREPARATION.view')->group(function () {
        Route::get('/boq-item-masters', [BoqItemMasterController::class, 'index']);
        Route::get('/boq-item-masters/categories', [BoqItemMasterController::class, 'categories']);
        Route::get('/boq-item-masters/{id}', [BoqItemMasterController::class, 'show'])->whereNumber('id');
    });
    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.BOQ_PREPARATION.create')->group(function () {
        Route::post('/boq-item-masters', [BoqItemMasterController::class, 'store']);
        Route::match(['put', 'patch'], '/boq-item-masters/{id}', [BoqItemMasterController::class, 'update'])->whereNumber('id');
        Route::delete('/boq-item-masters/{id}', [BoqItemMasterController::class, 'destroy'])->whereNumber('id');
        Route::patch('/boq-item-masters/{id}/restore', [BoqItemMasterController::class, 'restore'])->whereNumber('id');
    });

    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.BOQ_PREPARATION.view')
        ->get('/boqs', [BoqController::class, 'index']);

    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.BOQ_PREPARATION.create')
        ->post('/boqs', [BoqController::class, 'store']);

    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.BOQ_PREPARATION.view')
        ->get('/boqs/{boq}', [BoqController::class, 'show']);

    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.BOQ_PREPARATION.create')->group(function () {
        Route::match(['put', 'patch'], '/boqs/{boq}', [BoqController::class, 'update'])->whereNumber('boq');
        Route::delete('/boqs/{boq}', [BoqController::class, 'destroy'])->whereNumber('boq');
        Route::post('/boqs/{boq}/items', [BoqController::class, 'storeItem'])->whereNumber('boq');
        Route::match(['put', 'patch'], '/boq-items/{boqItem}', [BoqController::class, 'updateItem'])->whereNumber('boqItem');
        Route::delete('/boqs/{boq}/items/{boqItem}', [BoqController::class, 'destroyItem'])->whereNumber(['boq', 'boqItem']);
    });
    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.BOQ_PREPARATION.view')
        ->get('/boqs/{boq}/items', [BoqController::class, 'items'])->whereNumber('boq');

    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.BOQ_PREPARATION.create')
        ->post('/boqs/{boq}/revisions', [BoqController::class, 'storeRevision']);

    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.BOQ_PREPARATION.create')
        ->post('/boqs/{boq}/submit-approval', [BoqController::class, 'submitForApproval'])->whereNumber('boq');

    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.BOQ_PREPARATION.approve')
        ->patch('/boqs/{boq}/approve', [BoqController::class, 'approve']);

    // Estimates and the estimation dashboard (the shape the Estimation screens use).
    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.BOQ_PREPARATION.view')->group(function () {
        Route::get('/dashboard/estimation', [EstimateController::class, 'dashboard']);
        Route::get('/estimates', [EstimateController::class, 'index']);
        Route::get('/estimates/{estimate}', [EstimateController::class, 'show'])->whereNumber('estimate');
        Route::get('/estimates/{estimate}/analytics', [EstimateController::class, 'analytics'])->whereNumber('estimate');
    });
    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.BOQ_PREPARATION.create')->group(function () {
        Route::post('/estimates', [EstimateController::class, 'store']);
        Route::match(['put', 'patch'], '/estimates/{estimate}', [EstimateController::class, 'update'])->whereNumber('estimate');
        Route::delete('/estimates/{estimate}', [EstimateController::class, 'destroy'])->whereNumber('estimate');
    });
    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.BOQ_PREPARATION.approve')
        ->post('/estimates/{estimate}/approve', [EstimateController::class, 'approve'])->whereNumber('estimate');

    // Rate analysis / vendor comparison — route only requires the general
    // "create" permission; the feature-on check happens per-call inside
    // BoqService (so the SAME 403 shape is returned whether the module
    // route itself is blocked, or just this particular sub-feature is off).
    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.RATE_ANALYSIS.create')
        ->post('/boq-items/{boqItem}/rate-analysis', [RateAnalysisController::class, 'store']);

    Route::middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.VENDOR_RATE_COMPARISON.create')
        ->post('/boq-items/{boqItem}/vendor-comparisons', [VendorRateComparisonController::class, 'store']);

    Route::middleware('feature:ESTIMATION,BUDGET_PREPARATION,ESTIMATION.BUDGET_PREPARATION.create')
        ->post('/budgets', [BudgetController::class, 'store']);

    Route::middleware('feature:ESTIMATION,BUDGET_PREPARATION,ESTIMATION.BUDGET_PREPARATION.view')
        ->get('/budgets/{budget}', [BudgetController::class, 'show']);

    Route::middleware('feature:ESTIMATION,BUDGET_PREPARATION,ESTIMATION.BUDGET_PREPARATION.approve')
        ->patch('/budgets/{budget}/approve', [BudgetController::class, 'approve']);
});
