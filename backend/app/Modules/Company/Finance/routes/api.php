<?php

declare(strict_types=1);

use App\Modules\Company\Finance\Http\Controllers\ExpenseController;
use App\Modules\Company\Finance\Http\Controllers\FinanceController;
use App\Modules\Company\Finance\Http\Controllers\InvoiceController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Finance & Cost Control Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/finance by FinanceServiceProvider.
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    // Expense management (site expenses, petty cash, approvals)
    Route::middleware('feature:FINANCE,EXPENSE_MANAGEMENT,FINANCE.EXPENSE_MANAGEMENT.view')->group(function () {
        Route::get('/expenses', [ExpenseController::class, 'index']);
        Route::get('/petty-cash', [FinanceController::class, 'pettyCash']);
    });
    Route::middleware('feature:FINANCE,EXPENSE_MANAGEMENT,FINANCE.EXPENSE_MANAGEMENT.create')->group(function () {
        Route::post('/expenses', [ExpenseController::class, 'store']);
        Route::post('/petty-cash', [FinanceController::class, 'storePettyCash']);
    });
    Route::middleware('feature:FINANCE,EXPENSE_MANAGEMENT,FINANCE.EXPENSE_MANAGEMENT.approve')->group(function () {
        Route::patch('/expenses/{expense}/approve', [ExpenseController::class, 'approve']);
        Route::patch('/expenses/{expense}/reject', [ExpenseController::class, 'reject']);
    });

    // Revenue management (GST invoicing, collections)
    Route::middleware('feature:FINANCE,REVENUE_MANAGEMENT,FINANCE.REVENUE_MANAGEMENT.view')->group(function () {
        Route::get('/invoices', [InvoiceController::class, 'index']);
        Route::get('/invoices/{invoice}', [InvoiceController::class, 'show']);
    });
    Route::middleware('feature:FINANCE,REVENUE_MANAGEMENT,FINANCE.REVENUE_MANAGEMENT.create')->group(function () {
        Route::post('/invoices', [InvoiceController::class, 'store']);
        Route::post('/tax-invoices', [InvoiceController::class, 'storeTaxInvoice']);
        Route::post('/invoices/{invoice}/payments', [InvoiceController::class, 'storePayment']);
    });
    Route::middleware('feature:FINANCE,REVENUE_MANAGEMENT,FINANCE.REVENUE_MANAGEMENT.edit')
        ->patch('/invoices/{invoice}/send', [InvoiceController::class, 'send']);
    Route::middleware('feature:FINANCE,REVENUE_MANAGEMENT,FINANCE.REVENUE_MANAGEMENT.edit')
        ->delete('/invoices/{invoice}', [InvoiceController::class, 'destroy']);

    // Budget management (cost centers, allocation, budget vs actual)
    Route::middleware('feature:FINANCE,BUDGET_MANAGEMENT,FINANCE.BUDGET_MANAGEMENT.view')->group(function () {
        Route::get('/cost-centers', [FinanceController::class, 'costCenters']);
        Route::get('/projects/{project}/budget', [FinanceController::class, 'budget']);
    });
    Route::middleware('feature:FINANCE,BUDGET_MANAGEMENT,FINANCE.BUDGET_MANAGEMENT.create')->group(function () {
        Route::post('/cost-centers', [FinanceController::class, 'storeCostCenter']);
        Route::put('/projects/{project}/budget', [FinanceController::class, 'saveBudget']);
    });

    // Financial reporting
    Route::middleware('feature:FINANCE,FINANCIAL_REPORTING,FINANCE.FINANCIAL_REPORTING.view')->prefix('reports')->group(function () {
        Route::get('/profit-loss', [FinanceController::class, 'profitAndLoss']);
        Route::get('/cash-flow', [FinanceController::class, 'cashFlow']);
        Route::get('/receivables', [FinanceController::class, 'receivables']);
        Route::get('/payables', [FinanceController::class, 'payables']);
        Route::get('/project-profitability', [FinanceController::class, 'profitability']);
    });
});
