<?php

declare(strict_types=1);

use App\Modules\Company\Warehouse\Http\Controllers\StockCountController;
use App\Modules\Company\Warehouse\Http\Controllers\WarehouseController;
use App\Modules\Company\Warehouse\Http\Controllers\WarehouseOperationsController;
use App\Modules\Company\Warehouse\Http\Controllers\WarehouseTransferController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Warehouse Management Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/warehouse by WarehouseServiceProvider.
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    // Structure: warehouses, hierarchy, bins
    Route::middleware('feature:WAREHOUSE,WAREHOUSE_STRUCTURE,WAREHOUSE.WAREHOUSE_STRUCTURE.view')->group(function () {
        Route::get('/warehouses', [WarehouseController::class, 'index']);
        Route::get('/warehouses/{warehouse}', [WarehouseController::class, 'show']);
    });
    Route::middleware('feature:WAREHOUSE,WAREHOUSE_STRUCTURE,WAREHOUSE.WAREHOUSE_STRUCTURE.create')->group(function () {
        Route::post('/warehouses', [WarehouseController::class, 'store']);
        Route::patch('/warehouses/{warehouse}', [WarehouseController::class, 'update']);
        Route::delete('/warehouses/{warehouse}', [WarehouseController::class, 'destroy']);
        Route::post('/warehouses/{warehouse}/bins', [WarehouseController::class, 'storeBin']);
        Route::patch('/bins/{bin}', [WarehouseController::class, 'updateBin']);
    });

    // Operations: stock, movements, receiving, dispatch, reservations
    Route::middleware('feature:WAREHOUSE,WAREHOUSE_OPERATIONS,WAREHOUSE.WAREHOUSE_OPERATIONS.view')->group(function () {
        Route::get('/stock', [WarehouseController::class, 'stock']);
        Route::get('/movements', [WarehouseController::class, 'movements']);
        Route::get('/reservations', [WarehouseOperationsController::class, 'reservations']);
    });
    Route::middleware('feature:WAREHOUSE,WAREHOUSE_OPERATIONS,WAREHOUSE.WAREHOUSE_OPERATIONS.create')->group(function () {
        Route::post('/receipts', [WarehouseOperationsController::class, 'receive']);
        Route::post('/dispatches', [WarehouseOperationsController::class, 'dispatch']);
        Route::post('/reservations', [WarehouseOperationsController::class, 'reserve']);
        Route::patch('/reservations/{reservation}/release', [WarehouseOperationsController::class, 'releaseReservation']);
        Route::patch('/reservations/{reservation}/fulfil', [WarehouseOperationsController::class, 'fulfilReservation']);
    });
    Route::middleware('feature:WAREHOUSE,WAREHOUSE_OPERATIONS,WAREHOUSE.WAREHOUSE_OPERATIONS.approve')
        ->post('/adjustments', [WarehouseOperationsController::class, 'adjust']);

    // Inter-warehouse transfers
    Route::middleware('feature:WAREHOUSE,TRANSFERS,WAREHOUSE.TRANSFERS.view')->group(function () {
        Route::get('/transfers', [WarehouseTransferController::class, 'index']);
        Route::get('/transfers/{transfer}', [WarehouseTransferController::class, 'show']);
    });
    Route::middleware('feature:WAREHOUSE,TRANSFERS,WAREHOUSE.TRANSFERS.create')->group(function () {
        Route::post('/transfers', [WarehouseTransferController::class, 'store']);
        Route::patch('/transfers/{transfer}/dispatch', [WarehouseTransferController::class, 'dispatch']);
        Route::patch('/transfers/{transfer}/receive', [WarehouseTransferController::class, 'receive']);
        Route::patch('/transfers/{transfer}/cancel', [WarehouseTransferController::class, 'cancel']);
    });
    Route::middleware('feature:WAREHOUSE,TRANSFERS,WAREHOUSE.TRANSFERS.approve')->group(function () {
        Route::patch('/transfers/{transfer}/approve', [WarehouseTransferController::class, 'approve']);
        Route::patch('/transfers/{transfer}/reject', [WarehouseTransferController::class, 'reject']);
    });

    // Monitoring: stock counts, reconciliation, KPIs, alerts, aging
    Route::middleware('feature:WAREHOUSE,WAREHOUSE_MONITORING,WAREHOUSE.WAREHOUSE_MONITORING.view')->group(function () {
        Route::get('/stock-counts', [StockCountController::class, 'index']);
        Route::get('/stock-counts/{count}', [StockCountController::class, 'show']);
        Route::get('/reports/kpis', [StockCountController::class, 'kpis']);
        Route::get('/reports/reorder-alerts', [StockCountController::class, 'reorderAlerts']);
        Route::get('/reports/aging', [StockCountController::class, 'aging']);
    });
    Route::middleware('feature:WAREHOUSE,WAREHOUSE_MONITORING,WAREHOUSE.WAREHOUSE_MONITORING.create')->group(function () {
        Route::post('/stock-counts', [StockCountController::class, 'store']);
        Route::patch('/stock-counts/{count}', [StockCountController::class, 'record']);
    });
    Route::middleware('feature:WAREHOUSE,WAREHOUSE_MONITORING,WAREHOUSE.WAREHOUSE_MONITORING.approve')
        ->patch('/stock-counts/{count}/post', [StockCountController::class, 'post']);
});
