<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Services;

use App\Modules\Company\Shared\Services\FeatureAccessService;
use App\Modules\Company\Vendor\DTOs\QuotationDTO;
use App\Modules\Company\Vendor\DTOs\RfqDTO;
use App\Modules\Company\Vendor\Models\Quotation;
use App\Modules\Company\Vendor\Models\Rfq;
use App\Modules\Company\Vendor\Repositories\Contracts\RfqRepositoryInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The RFQ -> Quotation -> Award flow underneath "Vendor Portal" from the
 * proposal: an RFQ goes out to a set of vendors, each can submit exactly
 * one quotation, and awarding one automatically rejects the others.
 */
final class RfqService
{
    public function __construct(
        private readonly RfqRepositoryInterface $rfqs,
        private readonly FeatureAccessService $access,
    ) {}

    public function create(RfqDTO $dto): Rfq
    {
        return DB::transaction(function () use ($dto) {
            $rfq = $this->rfqs->create([
                'project_id' => $dto->projectId,
                'title' => $dto->title,
                'due_date' => $dto->dueDate,
                'status' => 'open',
            ]);

            if (! empty($dto->vendorIds)) {
                $rfq->vendors()->attach($dto->vendorIds, ['invited_at' => now()]);
            }

            return $rfq->fresh('vendors');
        });
    }

    public function submitQuotation(Rfq $rfq, QuotationDTO $dto): Quotation
    {
        if (! $this->access->isFeatureEnabled('VENDOR.VENDOR_PORTAL')) {
            throw ValidationException::withMessages(['feature' => 'Vendor Portal is not enabled for this account.']);
        }

        if ($rfq->status !== 'open') {
            throw ValidationException::withMessages(['status' => 'This RFQ is no longer accepting quotations.']);
        }

        $isInvited = $rfq->vendors()->where('vendors.id', $dto->vendorId)->exists();
        if (! $isInvited) {
            throw ValidationException::withMessages(['vendor_id' => 'This vendor was not invited to this RFQ.']);
        }

        return $rfq->quotations()->updateOrCreate(
            ['vendor_id' => $dto->vendorId],
            ['total_amount' => $dto->totalAmount, 'status' => 'submitted', 'submitted_at' => now()]
        );
    }

    public function award(Rfq $rfq, Quotation $winner): Rfq
    {
        return DB::transaction(function () use ($rfq, $winner) {
            $rfq->quotations()->where('id', '!=', $winner->id)->update(['status' => 'rejected']);
            $winner->update(['status' => 'awarded']);
            $rfq->update(['status' => 'closed']);

            return $rfq->fresh(['quotations.vendor']);
        });
    }
}
