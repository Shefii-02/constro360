<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Services;

use App\Models\User;
use App\Modules\Company\DMS\Models\Document;
use App\Modules\Company\DMS\Models\DocumentApproval;

final class DocumentApprovalService
{
    public function requestApproval(Document $document, User $approver): DocumentApproval
    {
        return $document->approvals()->create([
            'approver_id' => $approver->id,
            'status' => 'pending',
        ]);
    }

    public function sign(DocumentApproval $approval, string $signatureUrl): DocumentApproval
    {
        $approval->update([
            'status' => 'approved',
            'signed_at' => now(),
            'signature_url' => $signatureUrl,
        ]);

        return $approval->fresh();
    }

    public function reject(DocumentApproval $approval): DocumentApproval
    {
        $approval->update(['status' => 'rejected']);

        return $approval->fresh();
    }
}
