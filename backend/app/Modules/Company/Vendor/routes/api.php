<?php

declare(strict_types=1);

use App\Modules\Company\Vendor\Http\Controllers\RfqController;
use App\Modules\Company\Vendor\Http\Controllers\VendorCategoryController;
use App\Modules\Company\Vendor\Http\Controllers\VendorController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Vendor Management Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/vendors by VendorServiceProvider.
| RFQ routes use their own /rfqs prefix so they never collide with
| /vendors/{vendor} wildcard matching (same lesson as Project Execution).
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {



    /*
        |--------------------------------------------------------------------------
        | Vendor Categories
        |--------------------------------------------------------------------------
        */

    // Alias used by some clients: /vendors/categories == /vendors/vendor-categories.
    // Must stay above the /{vendor} wildcard or "categories" is read as a vendor id.
    Route::get('categories', [VendorCategoryController::class, 'index']);

    Route::prefix('vendor-categories')
        ->group(function () {

            Route::get(
                '/',
                [VendorCategoryController::class, 'index']
            );

            Route::post(
                '/',
                [VendorCategoryController::class, 'store']
            );

            Route::get(
                '/{vendorCategory}',
                [VendorCategoryController::class, 'show']
            );

            Route::patch(
                '/{vendorCategory}',
                [VendorCategoryController::class, 'update']
            );

            Route::delete(
                '/{vendorCategory}',
                [VendorCategoryController::class, 'destroy']
            );

            Route::patch(
                '/{vendorCategory}/restore',
                [VendorCategoryController::class, 'restore']
            );
        });



            Route::get(
                '/',
                [VendorController::class, 'index']
            );

            Route::post(
                '/',
                [VendorController::class, 'store']
            );

            Route::get(
                '/{vendor}',
                [VendorController::class, 'show']
            )->whereNumber('vendor');

            Route::patch(
                '/{vendor}',
                [VendorController::class, 'update']
            )->whereNumber('vendor');

            Route::delete(
                '/{vendor}',
                [VendorController::class, 'destroy']
            )->whereNumber('vendor');

            Route::patch(
                '/{vendor}/restore',
                [VendorController::class, 'restore']
            )->whereNumber('vendor');



    // Route::middleware('feature:VENDOR,VENDOR_REGISTRATION,VENDOR.VENDOR_REGISTRATION.view')
    //     ->get('/', [VendorController::class, 'index']);
    // Route::middleware('feature:VENDOR,VENDOR_REGISTRATION,VENDOR.VENDOR_REGISTRATION.create')
    //     ->post('/', [VendorController::class, 'store']);
    // Route::middleware('feature:VENDOR,VENDOR_REGISTRATION,VENDOR.VENDOR_REGISTRATION.view')
    //     ->get('/{vendor}', [VendorController::class, 'show']);
    // Route::middleware('feature:VENDOR,VENDOR_EVALUATION,VENDOR.VENDOR_EVALUATION.create')
    //     ->post('/{vendor}/scorecards', [VendorController::class, 'storeScorecard']);
    // Route::middleware('feature:VENDOR,VENDOR_REGISTRATION,VENDOR.VENDOR_REGISTRATION.edit')
    //     ->patch('/{vendor}/blacklist', [VendorController::class, 'blacklist']);

    Route::middleware('feature:VENDOR,VENDOR_PORTAL,VENDOR.VENDOR_PORTAL.create')
        ->post('/rfqs', [RfqController::class, 'store']);
    Route::middleware('feature:VENDOR,VENDOR_PORTAL,VENDOR.VENDOR_PORTAL.create')
        ->post('/rfqs/{rfq}/quotations', [RfqController::class, 'storeQuotation']);
    Route::middleware('feature:VENDOR,VENDOR_PORTAL,VENDOR.VENDOR_PORTAL.edit')
        ->patch('/rfqs/{rfq}/award/{quotation}', [RfqController::class, 'award']);
});
