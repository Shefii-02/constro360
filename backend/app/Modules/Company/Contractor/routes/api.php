<?php

declare(strict_types=1);

use App\Modules\Company\Contractor\Http\Controllers\ContractorController;
use App\Modules\Company\Contractor\Http\Controllers\ContractorReportController;
use App\Modules\Company\Contractor\Http\Controllers\RunningBillController;
use App\Modules\Company\Contractor\Http\Controllers\WorkOrderController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Contractor Management Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/contractors by ContractorServiceProvider.
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    // Static GET paths must be registered before GET /{contractor}.
    Route::middleware('feature:CONTRACTOR,WORK_ORDERS,CONTRACTOR.WORK_ORDERS.create')
        ->get('/work-orders', [ContractorReportController::class, 'workOrders']);
    Route::middleware('feature:CONTRACTOR,RUNNING_BILLS,CONTRACTOR.RUNNING_BILLS.create')
        ->get('/running-bills', [ContractorReportController::class, 'runningBills']);
    Route::middleware('feature:CONTRACTOR,CONTRACTOR_REGISTRATION,CONTRACTOR.CONTRACTOR_REGISTRATION.view')
        ->get('/ledger', [ContractorReportController::class, 'ledger']);
    Route::middleware('feature:CONTRACTOR,RUNNING_BILLS,CONTRACTOR.RUNNING_BILLS.approve')
        ->patch('/running-bills/{runningBill}/reject', [ContractorReportController::class, 'reject']);
    Route::middleware('feature:CONTRACTOR,CONTRACTOR_REGISTRATION,CONTRACTOR.CONTRACTOR_REGISTRATION.view')
        ->get('/{contractor}/evaluations', [ContractorReportController::class, 'evaluations']);

    Route::middleware('feature:CONTRACTOR,CONTRACTOR_REGISTRATION,CONTRACTOR.CONTRACTOR_REGISTRATION.view')
        ->get('/', [ContractorController::class, 'index']);
    Route::middleware('feature:CONTRACTOR,CONTRACTOR_REGISTRATION,CONTRACTOR.CONTRACTOR_REGISTRATION.create')
        ->post('/', [ContractorController::class, 'store']);
    Route::middleware('feature:CONTRACTOR,CONTRACTOR_REGISTRATION,CONTRACTOR.CONTRACTOR_REGISTRATION.view')
        ->get('/{contractor}', [ContractorController::class, 'show']);
    Route::middleware('feature:CONTRACTOR,CONTRACTOR_EVALUATION,CONTRACTOR.CONTRACTOR_EVALUATION.create')
        ->post('/{contractor}/evaluations', [ContractorController::class, 'storeEvaluation']);

    Route::middleware('feature:CONTRACTOR,WORK_ORDERS,CONTRACTOR.WORK_ORDERS.create')
        ->post('/work-orders', [WorkOrderController::class, 'store']);
    Route::middleware('feature:CONTRACTOR,WORK_ORDERS,CONTRACTOR.WORK_ORDERS.edit')
        ->patch('/work-orders/{workOrder}/complete', [WorkOrderController::class, 'complete']);
    Route::middleware('feature:CONTRACTOR,WORK_ORDERS,CONTRACTOR.WORK_ORDERS.edit')
        ->patch('/work-orders/{workOrder}/terminate', [WorkOrderController::class, 'terminate']);

    Route::middleware('feature:CONTRACTOR,RUNNING_BILLS,CONTRACTOR.RUNNING_BILLS.create')
        ->post('/running-bills', [RunningBillController::class, 'store']);
    Route::middleware('feature:CONTRACTOR,RUNNING_BILLS,CONTRACTOR.RUNNING_BILLS.approve')
        ->patch('/running-bills/{runningBill}/approve', [RunningBillController::class, 'approve']);
    Route::middleware('feature:CONTRACTOR,RUNNING_BILLS,CONTRACTOR.RUNNING_BILLS.edit')
        ->patch('/running-bills/{runningBill}/mark-paid', [RunningBillController::class, 'markPaid']);
});
