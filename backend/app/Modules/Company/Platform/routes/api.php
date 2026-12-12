<?php

declare(strict_types=1);

use App\Modules\Company\Platform\Http\Controllers\AuditLogController;
use App\Modules\Company\Platform\Http\Controllers\IntegrationController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Enterprise Platform & Security Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/platform by PlatformServiceProvider.
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    Route::middleware('feature:PLATFORM,SECURITY,PLATFORM.SECURITY.view')
        ->get('/audit-logs', [AuditLogController::class, 'forEntity']);
    Route::middleware('feature:PLATFORM,SECURITY,PLATFORM.SECURITY.view')
        ->get('/audit-logs/users/{userId}', [AuditLogController::class, 'forUser']);

    Route::middleware('feature:PLATFORM,INTEGRATION,PLATFORM.INTEGRATION.create')
        ->post('/integrations', [IntegrationController::class, 'store']);
    Route::middleware('feature:PLATFORM,INTEGRATION,PLATFORM.INTEGRATION.edit')
        ->patch('/integrations/{integration}/disconnect', [IntegrationController::class, 'disconnect']);
});
