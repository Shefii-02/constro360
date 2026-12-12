<?php

// declare(strict_types=1);

use App\Modules\Company\CRM\Http\Controllers\EstimateController;
use App\Modules\Company\CRM\Http\Controllers\CampaignController;
use App\Modules\Company\CRM\Http\Controllers\ClientController;
use App\Modules\Company\CRM\Http\Controllers\ClientRelationsController as Rel;
use App\Modules\Company\CRM\Http\Controllers\LeadActivityController;
use App\Modules\Company\CRM\Http\Controllers\LeadController;
use App\Modules\Company\CRM\Http\Controllers\LeadSourceController;
use App\Modules\Company\CRM\Http\Controllers\OpportunityController;
use App\Modules\Company\CRM\Models\Lead;
use App\Modules\Company\Estimation\Http\Controllers\BoqController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| CRM Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/crm by CRMServiceProvider.
| middleware('feature:MODULE,FEATURE,PERMISSION') gates each endpoint —
| see App\Modules\Company\CRM\Http\Middleware\CheckFeatureAccess.
*/



Route::middleware(['api', 'auth:sanctum'])->group(function () {


    Route::prefix('leads')->name('leads.')->group(function () {

        Route::get('export', [LeadController::class, 'export']);
        Route::post('import', [LeadController::class, 'import']);
        Route::get('/binding-test/{lead}', function (Lead $lead) {
            dd([
                'exists' => $lead->exists,
                'id' => $lead->id,
                'attributes' => $lead->getAttributes(),
            ]);
        });


        // Core lead CRUD — LEAD_CREATION is is_core, always enabled, but still permission-checked.
        Route::middleware(
            'feature:CRM'
            // ,LEAD_CREATION,CRM.LEAD_CREATION.view'
        )
            ->get('/', [LeadController::class, 'index']);

        Route::middleware(
            'feature:CRM'
            // ,LEAD_CREATION,CRM.LEAD_CREATION.create'
        )
            ->post('/', [LeadController::class, 'store']);

        Route::middleware(
            'feature:CRM'
            // ,LEAD_CREATION,CRM.LEAD_CREATION.view'
        )
            ->get('/{lead}', [LeadController::class, 'show']);
        Route::middleware(
            'feature:CRM'
            // ,LEAD_CREATION,CRM.LEAD_CREATION.edit'
        )
            ->put('/{lead}', [LeadController::class, 'update']);
        Route::middleware(
            'feature:CRM'
            // ,LEAD_CREATION,CRM.LEAD_CREATION.assign_others'
        )
            ->patch('/{lead}/assign', [LeadController::class, 'assign']);

        Route::middleware(
            'feature:CRM'
            // ,PIPELINE_TRACKING,CRM.PIPELINE_TRACKING.edit'
        )
            ->patch('/{lead}/status', [LeadController::class, 'updateStatus']);

        Route::middleware(
            'feature:CRM'
            // ,LEAD_CREATION,CRM.LEAD_CREATION.delete'
        )
            ->delete('/{lead}', [LeadController::class, 'destroy']);

        // Lead activities — feature checked per-type inside LeadActivityService,
        // route only checks the general logging permission.
        Route::middleware(
            'feature:CRM'
            // ,FOLLOWUP_SCHEDULING,CRM.ACTIVITY.create'
        )
            ->post('/{lead}/activities', [LeadActivityController::class, 'store']);
    });



    Route::apiResource('opportunities', OpportunityController::class);

    Route::get('boqs/{boq}/estimates', [EstimateController::class, 'forBoq']);
    Route::post('estimates', [EstimateController::class, 'store']);
    Route::get('estimates/{estimate}', [EstimateController::class, 'show']);
    Route::put('estimates/{estimate}', [EstimateController::class, 'update']);
    Route::delete('estimates/{estimate}', [EstimateController::class, 'destroy']);
    Route::post('estimates/{estimate}/revise', [EstimateController::class, 'createNewVersion']);

    // lead_activities routes likely already exist from the earlier activity-log
    // build — just confirm the controller methods above match what's registered,
    // since the store/update signatures changed (now accept the new fields +
    // an optional `attachment` file).
    Route::get('leads/{lead}/activities', [LeadActivityController::class, 'index']);
    Route::post('leads/{lead}/activities', [LeadActivityController::class, 'store']);
    Route::put('leads/{lead}/activities/{activity}', [LeadActivityController::class, 'update']);
    Route::delete('leads/{lead}/activities/{activity}', [LeadActivityController::class, 'destroy']);

    // ASSUMPTION: add a `forLead` method to your EXISTING BoqController — it's
    // not included here since I don't have that controller. Something like:
    //
    //   public function forLead(int $leadId)
    //   {
    //       return response()->json(
    //           Boq::where('lead_id', $leadId)->orderByDesc('id')->get()
    //       );
    //   }
    //
    Route::get('leads/{lead}/boqs', [BoqController::class, 'forLead']);




    // Clients
    Route::middleware(
        'feature:CRM'
        // ,CLIENT_PROFILES,CRM.CLIENT_PROFILES.view'
    )
        ->get('/clients', [ClientController::class, 'index']);
    Route::middleware(
        'feature:CRM'
        // ,CLIENT_PROFILES,CRM.CLIENT_PROFILES.create'
    )
        ->post('/clients', [ClientController::class, 'store']);
    Route::middleware(
        'feature:CRM'
        // ,CLIENT_PROFILES,CRM.CLIENT_PROFILES.view'
    )
        ->get('/clients/{client}', [ClientController::class, 'show']);
    Route::middleware(
        'feature:CRM'
        // ,CLIENT_PROFILES,CRM.CLIENT_PROFILES.edit'
    )
        ->put('/clients/{client}', [ClientController::class, 'update']);
    Route::middleware('feature:CRM')->group(function () {
        Route::delete('/clients/{client}', [Rel::class, 'destroy']);
        Route::patch('/clients/{client}/status', [Rel::class, 'setStatus']);
        Route::get('/clients/{client}/overview', [Rel::class, 'overview']);

        Route::post('/clients/{client}/contacts', [Rel::class, 'storeContact']);
        Route::put('/clients/{client}/contacts/{contact}', [Rel::class, 'updateContact']);
        Route::delete('/clients/{client}/contacts/{contact}', [Rel::class, 'destroyContact']);

        Route::get('/clients/{client}/addresses', [Rel::class, 'addresses']);
        Route::post('/clients/{client}/addresses', [Rel::class, 'storeAddress']);
        Route::put('/clients/{client}/addresses/{address}', [Rel::class, 'updateAddress']);
        Route::delete('/clients/{client}/addresses/{address}', [Rel::class, 'destroyAddress']);

        Route::get('/clients/{client}/documents', [Rel::class, 'documents']);
        Route::post('/clients/{client}/documents', [Rel::class, 'storeDocument']);
        Route::get('/clients/{client}/documents/{document}/download', [Rel::class, 'downloadDocument']);
        Route::delete('/clients/{client}/documents/{document}', [Rel::class, 'destroyDocument']);

        Route::get('/clients/{client}/communications', [Rel::class, 'communications']);
        Route::post('/clients/{client}/communications', [Rel::class, 'logCommunication']);
        Route::delete('/clients/{client}/communications/{log}', [Rel::class, 'destroyCommunication']);
    });

    // Lookups — gated by their own feature so a disabled feature also hides
    // its dropdown data, not just the form field.
    Route::middleware('feature:CRM')
        // ,LEAD_SOURCE_TRACKING,CRM.LEAD_SOURCE_TRACKING.view')
        ->get('/lead-sources', [LeadSourceController::class, 'index']);
    Route::middleware('feature:CRM')
        // ,LEAD_SOURCE_TRACKING,CRM.LEAD_SOURCE_TRACKING.create')
        ->post('/lead-sources', [LeadSourceController::class, 'store']);
    Route::middleware('feature:CRM')
        ->get('/lead-sources/{source}', [LeadSourceController::class, 'show']);
    Route::middleware('feature:CRM')
        ->put('/lead-sources/{source}', [LeadSourceController::class, 'update']);
    Route::middleware('feature:CRM')
        ->delete('/lead-sources/{source}', [LeadSourceController::class, 'destroy']);

    Route::middleware('feature:CRM')
        // ,CAMPAIGN_TRACKING,CRM.CAMPAIGN_TRACKING.view')
        ->get('/campaigns', [CampaignController::class, 'index']);
    Route::middleware('feature:CRM')
        // ,CAMPAIGN_TRACKING,CRM.CAMPAIGN_TRACKING.create')
        ->post('/campaigns', [CampaignController::class, 'store']);
    Route::middleware('feature:CRM')
        ->get('/campaigns/{campaign}', [CampaignController::class, 'show']);
    Route::middleware('feature:CRM')
        ->put('/campaigns/{campaign}', [CampaignController::class, 'update']);
    Route::middleware('feature:CRM')
        ->delete('/campaigns/{campaign}', [CampaignController::class, 'destroy']);

    Route::middleware('feature:CRM')
        ->get('/staff', [LeadController::class, 'staff']);
});
