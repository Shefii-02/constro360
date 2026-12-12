<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Proposal\DTOs\ProposalApprovalDTO;
use App\Modules\Company\Proposal\Http\Requests\StoreProposalApprovalRequest;
use App\Modules\Company\Proposal\Models\Proposal;
use App\Modules\Company\Proposal\Services\ProposalApprovalService;
use Illuminate\Http\JsonResponse;

final class ProposalApprovalController extends Controller
{
    public function __construct(private readonly ProposalApprovalService $service) {}

    public function store(StoreProposalApprovalRequest $request, Proposal $proposal): JsonResponse
    {
        $dto = ProposalApprovalDTO::fromArray($request->validated(), $request->ip());
        $approval = $this->service->record($proposal, $dto);

        return response()->json($approval, 201);
    }
}
