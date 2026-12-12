<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Repositories;

use App\Modules\Company\DMS\Models\Document;
use App\Modules\Company\DMS\Repositories\Contracts\DocumentRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class DocumentRepository implements DocumentRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator
    {
        return Document::query()
            ->when($filters['project_id'] ?? null, fn ($q, $id) => $q->where('project_id', $id))
            ->when($filters['category'] ?? null, fn ($q, $category) => $q->where('category', $category))
            ->latest('id')
            ->paginate($perPage);
    }

    public function findOrFail(int $id): Document
    {
        return Document::query()->with(['versions', 'approvals', 'uploadedBy'])->findOrFail($id);
    }

    public function create(array $data): Document
    {
        return Document::query()->create($data);
    }
}
