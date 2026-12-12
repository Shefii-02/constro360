<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\DMS\DTOs\DocumentDTO;
use App\Modules\Company\DMS\Http\Requests\StoreDocumentRequest;
use App\Modules\Company\DMS\Http\Requests\StoreDocumentVersionRequest;
use App\Modules\Company\DMS\Http\Resources\DocumentResource;
use App\Modules\Company\DMS\Models\Document;
use App\Modules\Company\DMS\Services\DocumentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class DocumentController extends Controller
{
    public function __construct(private readonly DocumentService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return DocumentResource::collection(
            \App\Modules\Company\DMS\Models\Document::query()
                ->when($request->get('project_id'), fn ($q, $id) => $q->where('project_id', $id))
                ->when($request->get('category'), fn ($q, $c) => $q->where('category', $c))
                ->latest('id')
                ->paginate(20)
        );
    }

    public function store(StoreDocumentRequest $request): JsonResponse
    {
        $document = $this->service->upload(DocumentDTO::fromArray($request->validated()), $request->user());

        return (new DocumentResource($document))->response()->setStatusCode(201);
    }

    public function storeVersion(StoreDocumentVersionRequest $request, Document $document): DocumentResource
    {
        return new DocumentResource(
            $this->service->uploadNewVersion($document, $request->validated('file_url'), $request->user())
        );
    }
}
