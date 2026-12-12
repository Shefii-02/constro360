<?php

declare(strict_types=1);

use App\Modules\Company\Procurement\Http\Controllers\GrnController;
use App\Modules\Company\Procurement\Http\Controllers\MaterialRequestController;
use App\Modules\Company\Procurement\Http\Controllers\ProcurementReportController;
use App\Modules\Company\Procurement\Http\Controllers\PurchaseOrderController;
use App\Modules\Company\Procurement\Http\Controllers\RequisitionController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Procurement Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/procurement by ProcurementServiceProvider.
| Full chain: material-requests -> requisitions -> purchase-orders -> grns.
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    Route::middleware('feature:PROCUREMENT,PURCHASE_ORDERS,PROCUREMENT.PURCHASE_ORDERS.view')->group(function () {
        Route::get('/material-requests', [ProcurementReportController::class, 'materialRequests']);
        Route::get('/requisitions', [ProcurementReportController::class, 'requisitions']);
        Route::get('/grns', [ProcurementReportController::class, 'grns']);
        Route::get('/analytics', [ProcurementReportController::class, 'analytics']);
    });

    Route::middleware('feature:PROCUREMENT,MATERIAL_REQUESTS,PROCUREMENT.MATERIAL_REQUESTS.create')
        ->post('/material-requests', [MaterialRequestController::class, 'store']);
    Route::middleware('feature:PROCUREMENT,MATERIAL_REQUESTS,PROCUREMENT.MATERIAL_REQUESTS.edit')
        ->patch('/material-requests/{materialRequest}/status', [MaterialRequestController::class, 'updateStatus']);

    Route::middleware('feature:PROCUREMENT,PURCHASE_REQUISITIONS,PROCUREMENT.PURCHASE_REQUISITIONS.create')
        ->post('/requisitions', [RequisitionController::class, 'store']);
    Route::middleware('feature:PROCUREMENT,PURCHASE_REQUISITIONS,PROCUREMENT.PURCHASE_REQUISITIONS.edit')
        ->patch('/requisitions/{purchaseRequisition}/submit', [RequisitionController::class, 'submit']);
    Route::middleware('feature:PROCUREMENT,APPROVAL_WORKFLOW,PROCUREMENT.APPROVAL_WORKFLOW.approve')
        ->patch('/requisitions/{purchaseRequisition}/approve', [RequisitionController::class, 'approve']);

    Route::middleware('feature:PROCUREMENT,PURCHASE_ORDERS,PROCUREMENT.PURCHASE_ORDERS.view')
        ->get('/purchase-orders', [PurchaseOrderController::class, 'index']);
    Route::middleware('feature:PROCUREMENT,PURCHASE_ORDERS,PROCUREMENT.PURCHASE_ORDERS.create')
        ->post('/purchase-orders', [PurchaseOrderController::class, 'store']);
    Route::middleware('feature:PROCUREMENT,PURCHASE_ORDERS,PROCUREMENT.PURCHASE_ORDERS.view')
        ->get('/purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'show']);
    Route::middleware('feature:PROCUREMENT,APPROVAL_WORKFLOW,PROCUREMENT.PURCHASE_ORDERS.approve')
        ->patch('/purchase-orders/{purchaseOrder}/approve', [PurchaseOrderController::class, 'approve']);
    Route::middleware('feature:PROCUREMENT,PURCHASE_ORDERS,PROCUREMENT.PURCHASE_ORDERS.edit')
        ->patch('/purchase-orders/{purchaseOrder}/cancel', [PurchaseOrderController::class, 'cancel']);

    Route::middleware('feature:PROCUREMENT,PURCHASE_ORDERS,PROCUREMENT.PURCHASE_ORDERS.view')
        ->get('/grns/{grn}', [GrnController::class, 'show'])->whereNumber('grn');
    Route::middleware('feature:PROCUREMENT,GOODS_RECEIPT,PROCUREMENT.GOODS_RECEIPT.create')
        ->post('/grns', [GrnController::class, 'store']);
});
