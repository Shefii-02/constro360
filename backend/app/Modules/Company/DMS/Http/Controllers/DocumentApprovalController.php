<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\DMS\Http\Requests\SignDocumentApprovalRequest;
use App\Modules\Company\DMS\Models\Document;
use App\Modules\Company\DMS\Models\DocumentApproval;
use App\Modules\Company\DMS\Services\DocumentApprovalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class DocumentApprovalController extends Controller
{
    public function __construct(private readonly DocumentApprovalService $service) {}

    public function store(Document $document, Request $request): JsonResponse
    {
        $approval = $this->service->requestApproval($document, $request->user());

        return response()->json($approval, 201);
    }

    public function sign(SignDocumentApprovalRequest $request, DocumentApproval $documentApproval): JsonResponse
    {
        return response()->json($this->service->sign($documentApproval, $request->validated('signature_url')));
    }

    public function reject(DocumentApproval $documentApproval): JsonResponse
    {
        return response()->json($this->service->reject($documentApproval));
    }
}
