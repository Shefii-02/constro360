<?php

declare(strict_types=1);

use App\Modules\Company\Mobile\Http\Controllers\DeviceTokenController;
use App\Modules\Company\Mobile\Http\Controllers\DprController;
use App\Modules\Company\Mobile\Http\Controllers\OfflineSyncController;
use App\Modules\Company\Mobile\Http\Controllers\SiteMediaController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Mobile Applications Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/mobile by MobileServiceProvider.
| These are the endpoints the Site Engineer / PM / CEO mobile apps call —
| no separate business logic beyond what's already in other modules,
| except the mobile-only concerns (DPR, media, device tokens, sync queue).
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    Route::middleware('feature:MOBILE,PUSH_NOTIFICATIONS,MOBILE.PUSH_NOTIFICATIONS.create')
        ->post('/devices', [DeviceTokenController::class, 'store']);
    Route::middleware('feature:MOBILE,PUSH_NOTIFICATIONS,MOBILE.PUSH_NOTIFICATIONS.edit')
        ->delete('/devices', [DeviceTokenController::class, 'destroy']);

    Route::middleware('feature:MOBILE,SITE_ENGINEER_APP,MOBILE.SITE_ENGINEER_APP.create')
        ->post('/dprs', [DprController::class, 'store']);
    Route::middleware('feature:PROJECT_EXECUTION,PROJECT_SETUP,PROJECT_EXECUTION.PROJECT_SETUP.view')->group(function () {
        Route::get('/dprs', [DprController::class, 'index']);
        Route::get('/dprs/prefill', [DprController::class, 'prefill']);
        Route::get('/dprs/{dpr}', [DprController::class, 'show'])->whereNumber('dpr');
        Route::get('/site-media/{siteMedia}/file', [SiteMediaController::class, 'file'])->whereNumber('siteMedia');
    });
    Route::middleware('feature:MOBILE,SITE_ENGINEER_APP,MOBILE.SITE_ENGINEER_APP.create')
        ->post('/site-media/upload', [SiteMediaController::class, 'upload']);

    Route::middleware('feature:MOBILE,SITE_ENGINEER_APP,MOBILE.SITE_ENGINEER_APP.create')
        ->post('/site-media', [SiteMediaController::class, 'store']);

    Route::middleware('feature:MOBILE,OFFLINE_SYNC,MOBILE.OFFLINE_SYNC.create')
        ->post('/sync-queue', [OfflineSyncController::class, 'store']);
    Route::middleware('feature:MOBILE,OFFLINE_SYNC,MOBILE.OFFLINE_SYNC.view')
        ->get('/sync-queue', [OfflineSyncController::class, 'index']);
    Route::middleware('feature:MOBILE,OFFLINE_SYNC,MOBILE.OFFLINE_SYNC.edit')
        ->patch('/sync-queue/{offlineSyncQueueItem}/result', [OfflineSyncController::class, 'markResult']);
});
