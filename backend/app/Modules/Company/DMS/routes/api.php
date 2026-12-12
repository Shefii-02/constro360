<?php

declare(strict_types=1);

use App\Modules\Company\DMS\Http\Controllers\ContractHubController;
use App\Modules\Company\DMS\Http\Controllers\DmsDashboardController;
use App\Modules\Company\DMS\Http\Controllers\FolderController;
use App\Modules\Company\DMS\Http\Controllers\LibraryController;
use App\Modules\Company\DMS\Http\Controllers\ReviewController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Document Management — mounted at /api/company/dms
|--------------------------------------------------------------------------
*/

Route::middleware(['api', 'auth:sanctum', 'feature:DMS'])->group(function () {
    Route::get('/meta', [DmsDashboardController::class, 'meta']);
    Route::get('/dashboard', [DmsDashboardController::class, 'dashboard']);

    Route::get('/folders', [FolderController::class, 'index']);
    Route::post('/folders', [FolderController::class, 'store']);
    Route::put('/folders/{id}', [FolderController::class, 'update'])->whereNumber('id');
    Route::delete('/folders/{id}', [FolderController::class, 'destroy'])->whereNumber('id');

    Route::get('/documents', [LibraryController::class, 'index']);
    Route::post('/documents', [LibraryController::class, 'store']);
    Route::post('/documents/bulk', [LibraryController::class, 'bulk']);
    Route::get('/documents/{id}', [LibraryController::class, 'show'])->whereNumber('id');
    Route::put('/documents/{id}', [LibraryController::class, 'update'])->whereNumber('id');
    Route::delete('/documents/{id}', [LibraryController::class, 'destroy'])->whereNumber('id');
    Route::patch('/documents/{id}/status', [LibraryController::class, 'setStatus'])->whereNumber('id');
    Route::post('/documents/{id}/versions', [LibraryController::class, 'storeVersion'])->whereNumber('id');
    Route::get('/documents/{id}/download', [LibraryController::class, 'download'])->whereNumber('id');
    Route::get('/documents/{id}/preview', [LibraryController::class, 'preview'])->whereNumber('id');
    Route::post('/documents/{id}/approvals', [ReviewController::class, 'request'])->whereNumber('id');

    Route::get('/approvals', [ReviewController::class, 'index']);
    Route::patch('/approvals/{approvalId}/sign', [ReviewController::class, 'sign'])->whereNumber('approvalId');
    Route::patch('/approvals/{approvalId}/reject', [ReviewController::class, 'reject'])->whereNumber('approvalId');
    Route::delete('/approvals/{approvalId}', [ReviewController::class, 'cancel'])->whereNumber('approvalId');
    Route::get('/approvals/{approvalId}/signature', [ReviewController::class, 'signature'])->whereNumber('approvalId');

    Route::get('/contracts', [ContractHubController::class, 'index']);
    Route::get('/contracts/summary', [ContractHubController::class, 'summary']);
    Route::post('/contracts', [ContractHubController::class, 'store']);
    Route::get('/contracts/{id}', [ContractHubController::class, 'show'])->whereNumber('id');
    Route::post('/contracts/{id}', [ContractHubController::class, 'update'])->whereNumber('id');   // POST (multipart-friendly); PUT also accepted
    Route::put('/contracts/{id}', [ContractHubController::class, 'update'])->whereNumber('id');
    Route::delete('/contracts/{id}', [ContractHubController::class, 'destroy'])->whereNumber('id');
});
