<?php

declare(strict_types=1);

use App\Http\Controllers\AuthController;
use App\Http\Controllers\MetaController;
use App\Http\Controllers\Api\NotificationController;
use App\Modules\Company\CRM\Http\Controllers\LeadActivityController;
use App\Modules\Company\CRM\Http\Controllers\LeadController;
use App\Modules\Company\CRM\Models\Lead;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\BoqItemMasterController;
use App\Http\Controllers\Api\LabourTypeController;
use App\Http\Controllers\Api\LabourRateController;
use App\Http\Controllers\Api\EquipmentController;
use App\Http\Controllers\Api\EquipmentRateController;
use App\Http\Controllers\Api\VendorController;
use App\Http\Controllers\Api\VendorMaterialRateController;

/*
|--------------------------------------------------------------------------
| Top-level API routes
|--------------------------------------------------------------------------
| Everything else lives in each module's own routes/api.php, loaded by
| that module's ServiceProvider (see bootstrap/providers.php). This file
| only carries the handful of routes that don't belong to any business
| module: login/logout and the feature-flags meta endpoint.
*/

Route::post('/company/auth/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/company/auth/logout', [AuthController::class, 'logout']);
    Route::get('/company/auth/me', [AuthController::class, 'me']);
    Route::get('/company/meta/feature-flags', [MetaController::class, 'featureFlags']);

    Route::get('/company/users/search', [NotificationController::class, 'searchUsers']);
    Route::get('/company/all-users', [NotificationController::class, 'allUsers']);
    Route::get('/company/notifications/unread-count', [NotificationController::class, 'unreadCount']);
    Route::post('/company/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::post('/company/notifications/{id}/read', [NotificationController::class, 'markRead']);
    Route::get('/company/notifications', [NotificationController::class, 'index']);
    Route::post('/company/notifications', [NotificationController::class, 'store']);
    Route::get('/company/notifications/{id}', [NotificationController::class, 'show']);
    Route::put('/company/notifications/{id}', [NotificationController::class, 'update']);
    Route::delete('/company/notifications/{id}', [NotificationController::class, 'destroy']);

    Route::apiResource(
        'boq-item-masters',
        BoqItemMasterController::class
    );

    Route::apiResource(
        'labour-types',
        LabourTypeController::class
    );

    Route::apiResource(
        'labour-rates',
        LabourRateController::class
    );

    Route::apiResource(
        'equipment',
        EquipmentController::class
    );

    Route::apiResource(
        'equipment-rates',
        EquipmentRateController::class
    );

    Route::apiResource(
        'vendors',
        VendorController::class
    );

    // Must be BEFORE apiResource
    Route::get(
        'vendor-material-rates/compare',
        [VendorMaterialRateController::class, 'compare']
    );

    Route::apiResource(
        'vendor-material-rates',
        VendorMaterialRateController::class
    );
});
