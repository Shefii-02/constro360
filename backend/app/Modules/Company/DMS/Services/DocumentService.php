<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Services;

use App\Models\User;
use App\Modules\Company\DMS\DTOs\DocumentDTO;
use App\Modules\Company\DMS\Models\Document;
use App\Modules\Company\DMS\Repositories\Contracts\DocumentRepositoryInterface;
use Illuminate\Support\Facades\DB;

/**
 * uploadNewVersion() is the "Version Control" feature from the proposal:
 * the Document row itself always reflects the CURRENT file_url/version,
 * while every prior state is preserved as a document_versions row — so
 * "what did this drawing look like before rev 3" is always answerable.
 */
final class DocumentService
{
    public function __construct(private readonly DocumentRepositoryInterface $documents) {}

    public function upload(DocumentDTO $dto, User $actor): Document
    {
        return $this->documents->create([
            'project_id' => $dto->projectId,
            'category' => $dto->category,
            'title' => $dto->title,
            'file_url' => $dto->fileUrl,
            'version' => 1,
            'uploaded_by' => $actor->id,
            'uploaded_at' => now(),
        ]);
    }

    public function uploadNewVersion(Document $document, string $fileUrl, User $actor): Document
    {
        return DB::transaction(function () use ($document, $fileUrl, $actor) {
            $nextVersion = $document->version + 1;

            $document->versions()->create([
                'version_no' => $document->version,
                'file_url' => $document->file_url,
                'changed_by' => $actor->id,
                'changed_at' => now(),
            ]);

            $document->update(['file_url' => $fileUrl, 'version' => $nextVersion]);

            return $document->fresh('versions');
        });
    }
}
