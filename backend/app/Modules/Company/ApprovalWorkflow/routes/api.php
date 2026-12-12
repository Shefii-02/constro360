<?php

declare(strict_types=1);

use App\Modules\Company\ApprovalWorkflow\Http\Controllers\ApprovalCenterController;
use App\Modules\Company\ApprovalWorkflow\Http\Controllers\DelegationController;
use App\Modules\Company\ApprovalWorkflow\Http\Controllers\PublicApprovalController;
use App\Modules\Company\ApprovalWorkflow\Http\Controllers\WorkflowAdminController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Approval Workflows — mounted at /api/company/approval-workflows
|--------------------------------------------------------------------------
| Any signed-in user can submit, view their involvement and (if they are an approver) act. Workflow
| configuration is admin-only (enforced in the controller). The `public/*` routes are tokenised email links.
*/

Route::middleware(['api', 'throttle:30,1'])->group(function () {
    Route::get('/public/{token}', [PublicApprovalController::class, 'show']);
    Route::post('/public/{token}', [PublicApprovalController::class, 'decide']);
});

Route::middleware(['api', 'auth:sanctum', 'feature:APPROVAL_WORKFLOW'])->group(function () {
    Route::get('/dashboard', [ApprovalCenterController::class, 'dashboard']);
    Route::get('/inbox', [ApprovalCenterController::class, 'inbox']);
    Route::get('/candidates', [ApprovalCenterController::class, 'candidates']);
    Route::get('/resolve', [ApprovalCenterController::class, 'resolve']);
    Route::post('/process', [ApprovalCenterController::class, 'process']);

    Route::get('/requests/{id}', [ApprovalCenterController::class, 'show'])->whereNumber('id');
    Route::post('/requests', [ApprovalCenterController::class, 'submit']);
    Route::patch('/requests/{id}/act', [ApprovalCenterController::class, 'act'])->whereNumber('id');
    Route::post('/requests/{id}/comment', [ApprovalCenterController::class, 'comment'])->whereNumber('id');
    Route::post('/requests/{id}/remind', [ApprovalCenterController::class, 'remind'])->whereNumber('id');
    Route::post('/requests/{id}/cancel', [ApprovalCenterController::class, 'cancel'])->whereNumber('id');

    Route::get('/delegations', [DelegationController::class, 'index']);
    Route::post('/delegations', [DelegationController::class, 'store']);
    Route::delete('/delegations/{id}', [DelegationController::class, 'destroy'])->whereNumber('id');

    Route::get('/meta', [WorkflowAdminController::class, 'meta']);
    Route::get('/workflows', [WorkflowAdminController::class, 'index']);
    Route::post('/workflows', [WorkflowAdminController::class, 'store']);
    Route::put('/workflows/{id}', [WorkflowAdminController::class, 'update'])->whereNumber('id');
    Route::patch('/workflows/{id}/toggle', [WorkflowAdminController::class, 'toggle'])->whereNumber('id');
    Route::delete('/workflows/{id}', [WorkflowAdminController::class, 'destroy'])->whereNumber('id');
});
