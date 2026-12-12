<?php

declare(strict_types=1);

use App\Modules\Company\Safety\Http\Controllers\IncidentController;
use App\Modules\Company\Safety\Http\Controllers\SafetyAuditController;
use App\Modules\Company\Safety\Http\Controllers\SafetyComplianceController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Safety Management Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/safety by SafetyServiceProvider.
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    // Site safety: checklists, audits, PPE
    Route::middleware('feature:SAFETY,SITE_SAFETY,SAFETY.SITE_SAFETY.view')->group(function () {
        Route::get('/checklists', [SafetyAuditController::class, 'checklists']);
        Route::get('/audits', [SafetyAuditController::class, 'index']);
        Route::get('/audits/{audit}', [SafetyAuditController::class, 'show']);
        Route::get('/ppe-checks', [SafetyComplianceController::class, 'ppeChecks']);
    });
    Route::middleware('feature:SAFETY,SITE_SAFETY,SAFETY.SITE_SAFETY.create')->group(function () {
        Route::post('/checklists', [SafetyAuditController::class, 'storeChecklist']);
        Route::patch('/checklists/{checklist}', [SafetyAuditController::class, 'updateChecklist']);
        Route::post('/audits', [SafetyAuditController::class, 'store']);
        Route::patch('/audits/{audit}/complete', [SafetyAuditController::class, 'complete']);
        Route::post('/ppe-checks', [SafetyComplianceController::class, 'storePpeCheck']);
    });

    // Incident management
    Route::middleware('feature:SAFETY,INCIDENT_MANAGEMENT,SAFETY.INCIDENT_MANAGEMENT.view')->group(function () {
        Route::get('/incidents', [IncidentController::class, 'index']);
        Route::get('/incidents/{incident}', [IncidentController::class, 'show']);
    });
    Route::middleware('feature:SAFETY,INCIDENT_MANAGEMENT,SAFETY.INCIDENT_MANAGEMENT.create')
        ->post('/incidents', [IncidentController::class, 'store']);
    Route::middleware('feature:SAFETY,INCIDENT_MANAGEMENT,SAFETY.INCIDENT_MANAGEMENT.approve')->group(function () {
        Route::patch('/incidents/{incident}/investigate', [IncidentController::class, 'investigate']);
        Route::patch('/incidents/{incident}/findings', [IncidentController::class, 'findings']);
        Route::patch('/incidents/{incident}/close', [IncidentController::class, 'close']);
    });

    // Compliance: training, certifications, reports
    Route::middleware('feature:SAFETY,COMPLIANCE,SAFETY.COMPLIANCE.view')->group(function () {
        Route::get('/trainings', [SafetyComplianceController::class, 'trainings']);
        Route::get('/certifications', [SafetyComplianceController::class, 'certifications']);
        Route::get('/reports/compliance', [SafetyComplianceController::class, 'complianceReport']);
    });
    Route::middleware('feature:SAFETY,COMPLIANCE,SAFETY.COMPLIANCE.create')->group(function () {
        Route::post('/trainings', [SafetyComplianceController::class, 'storeTraining']);
        Route::post('/certifications', [SafetyComplianceController::class, 'storeCertification']);
        Route::delete('/certifications/{certification}', [SafetyComplianceController::class, 'destroyCertification']);
    });
});
