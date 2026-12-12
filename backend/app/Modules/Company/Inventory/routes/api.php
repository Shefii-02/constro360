<?php

declare(strict_types=1);

use App\Modules\Company\Inventory\Http\Controllers\MaterialCategoryController;
use App\Modules\Company\Inventory\Http\Controllers\MaterialController;
use App\Modules\Company\Inventory\Http\Controllers\MaterialTransferController;
use App\Modules\Company\Inventory\Http\Controllers\SiteInventoryController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Inventory Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/inventory by InventoryServiceProvider.
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    Route::middleware('feature:INVENTORY,MATERIAL_MASTER,INVENTORY.MATERIAL_MASTER.view')
        ->get('/materials', [MaterialController::class, 'index']);
    Route::middleware('feature:INVENTORY,MATERIAL_MASTER,INVENTORY.MATERIAL_MASTER.create')
        ->post('/materials', [MaterialController::class, 'store']);
    Route::middleware('feature:INVENTORY,MATERIAL_MASTER,INVENTORY.MATERIAL_MASTER.view')
        ->get('/materials/{materialMaster}', [MaterialController::class, 'show']);
    Route::patch('/materials/{materialMaster}', [MaterialController::class, 'update']);
    Route::delete('/materials/{materialMaster}', [MaterialController::class, 'destroy']);
    Route::patch('/{id}/restore', [MaterialController::class, 'restore']);


    Route::middleware('feature:INVENTORY,SITE_INVENTORY,INVENTORY.SITE_INVENTORY.view')
        ->get('/site-inventory', [SiteInventoryController::class, 'index']);
    Route::middleware('feature:INVENTORY,SITE_INVENTORY,INVENTORY.SITE_INVENTORY.create')
        ->post('/site-inventory/receipts', [SiteInventoryController::class, 'storeReceipt']);
    Route::middleware('feature:INVENTORY,SITE_INVENTORY,INVENTORY.SITE_INVENTORY.create')
        ->post('/site-inventory/consumption', [SiteInventoryController::class, 'storeConsumption']);

    Route::middleware('feature:INVENTORY,SITE_INVENTORY,INVENTORY.SITE_INVENTORY.create')
        ->post('/transfers', [MaterialTransferController::class, 'store']);


    Route::prefix('/material-categories')
        ->group(function () {
            Route::get('/', [MaterialCategoryController::class, 'index']);
            Route::patch('/reorder', [MaterialCategoryController::class, 'reorder']);
            Route::post('/', [MaterialCategoryController::class, 'store']);
            Route::get('/{material_category}', [MaterialCategoryController::class, 'show']);
            Route::patch('/{material_category}', [MaterialCategoryController::class, 'update']);
            Route::delete('/{material_category}', [MaterialCategoryController::class, 'destroy']);
            Route::patch('/{id}/restore', [MaterialCategoryController::class, 'restore']);
        });
});
