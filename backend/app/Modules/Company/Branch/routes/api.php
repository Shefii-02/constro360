<?php

declare(strict_types=1);

use App\Modules\Company\Branch\Http\Controllers\BranchController;
use App\Modules\Company\Branch\Http\Controllers\BranchReportController;
use Illuminate\Support\Facades\Route;

/* Multi-Branch — mounted at /api/company/branches. Management + group reports are admin-only (enforced in the controllers). */
Route::middleware(['api', 'auth:sanctum', 'feature:BRANCH'])->group(function () {
    Route::get('/mine', [BranchController::class, 'mine']);
    Route::get('/report/dashboard', [BranchReportController::class, 'dashboard']);
    Route::get('/report/trend', [BranchReportController::class, 'trend']);
    Route::get('/report/pnl', [BranchReportController::class, 'pnl']);
    Route::get('/report/profitability', [BranchReportController::class, 'profitability']);
    Route::get('/assignable', [BranchController::class, 'assignable']);
    Route::post('/assign', [BranchController::class, 'assign']);
    Route::get('/users', [BranchController::class, 'allUsers']);

    Route::get('/', [BranchController::class, 'index']);
    Route::post('/', [BranchController::class, 'store']);
    Route::get('/{id}', [BranchController::class, 'show'])->whereNumber('id');
    Route::put('/{id}', [BranchController::class, 'update'])->whereNumber('id');
    Route::delete('/{id}', [BranchController::class, 'destroy'])->whereNumber('id');
    Route::post('/{id}/users', [BranchController::class, 'addUser'])->whereNumber('id');
    Route::delete('/{id}/users/{userId}', [BranchController::class, 'removeUser'])->whereNumber(['id', 'userId']);
    Route::patch('/{id}/users/{userId}/default', [BranchController::class, 'setDefault'])->whereNumber(['id', 'userId']);
});
