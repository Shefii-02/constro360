<?php

declare(strict_types=1);

use App\Modules\Company\Proposal\Http\Controllers\ProposalApprovalController;
use App\Modules\Company\Proposal\Http\Controllers\ProposalController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Proposal Management Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/proposals by ProposalServiceProvider.
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    Route::middleware('feature:PROPOSAL,PROPOSAL_GENERATION,PROPOSAL.PROPOSAL_GENERATION.view')
        ->get('/', [ProposalController::class, 'index']);
    Route::middleware('feature:PROPOSAL,PROPOSAL_GENERATION,PROPOSAL.PROPOSAL_GENERATION.create')
        ->post('/', [ProposalController::class, 'store']);
    Route::middleware('feature:PROPOSAL,PROPOSAL_GENERATION,PROPOSAL.PROPOSAL_GENERATION.view')
        ->get('/{proposal}', [ProposalController::class, 'show']);
    Route::middleware('feature:PROPOSAL,REVISION_MANAGEMENT,PROPOSAL.REVISION_MANAGEMENT.create')
        ->post('/{proposal}/revisions', [ProposalController::class, 'storeRevision']);
    Route::middleware('feature:PROPOSAL,PROPOSAL_GENERATION,PROPOSAL.PROPOSAL_GENERATION.edit')
        ->patch('/{proposal}/send', [ProposalController::class, 'send']);

    Route::middleware('feature:PROPOSAL,CLIENT_APPROVAL,PROPOSAL.CLIENT_APPROVAL.create')
        ->post('/{proposal}/approvals', [ProposalApprovalController::class, 'store']);
});
