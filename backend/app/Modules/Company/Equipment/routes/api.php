<?php

declare(strict_types=1);

use App\Modules\Company\Equipment\Http\Controllers\EquipmentAssignmentController;
use App\Modules\Company\Equipment\Http\Controllers\EquipmentController;
use App\Modules\Company\Equipment\Http\Controllers\EquipmentRateController;
use App\Modules\Company\Equipment\Http\Controllers\EquipmentRateCrudController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Equipment & Machinery Management Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/equipment by EquipmentServiceProvider.
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    // Must be BEFORE the /{equipmentAsset} wildcard routes below.
    Route::apiResource('equipment-rates', EquipmentRateCrudController::class)
        ->parameters(['equipment-rates' => 'equipmentRate']);

    Route::middleware('feature:EQUIPMENT,ASSET_REGISTRY,EQUIPMENT.ASSET_REGISTRY.view')
        ->get('/', [EquipmentController::class, 'index']);
    Route::middleware('feature:EQUIPMENT,ASSET_REGISTRY,EQUIPMENT.ASSET_REGISTRY.create')
        ->post('/', [EquipmentController::class, 'store']);
    Route::middleware('feature:EQUIPMENT,ASSET_REGISTRY,EQUIPMENT.ASSET_REGISTRY.view')
        ->get('/{equipmentAsset}', [EquipmentController::class, 'show']);
    Route::middleware('feature:EQUIPMENT,ASSET_REGISTRY,EQUIPMENT.ASSET_REGISTRY.edit')
        ->patch('/{equipmentAsset}', [EquipmentController::class, 'update']);
    Route::middleware('feature:EQUIPMENT,ASSET_REGISTRY,EQUIPMENT.ASSET_REGISTRY.edit')
        ->delete('/{equipmentAsset}', [EquipmentController::class, 'destroy']);
    Route::middleware('feature:EQUIPMENT,ASSET_REGISTRY,EQUIPMENT.ASSET_REGISTRY.edit')
        ->patch('/{equipmentAsset}/status', [EquipmentController::class, 'setMaintenance']);

    Route::middleware('feature:EQUIPMENT,ASSET_REGISTRY,EQUIPMENT.ASSET_REGISTRY.edit')
        ->post('/{equipmentAsset}/assignments', [EquipmentAssignmentController::class, 'store']);
    Route::middleware('feature:EQUIPMENT,ASSET_REGISTRY,EQUIPMENT.ASSET_REGISTRY.edit')
        ->patch('/assignments/{equipmentAssignment}/release', [EquipmentAssignmentController::class, 'release']);

    Route::get(
        '/{equipment}/rates',
        [EquipmentRateController::class, 'index']
    );

    Route::post(
        '/{equipment}/rates',
        [EquipmentRateController::class, 'store']
    );
});
