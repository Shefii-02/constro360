<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Services;

use App\Models\User;
use App\Modules\Company\Estimation\DTOs\BoqDTO;
use App\Modules\Company\Estimation\Models\Boq;
use App\Modules\Company\Estimation\Repositories\Contracts\BoqRepositoryInterface;
use App\Modules\Company\Shared\Services\FeatureAccessService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class BoqService
{
    public function __construct(
        private readonly BoqRepositoryInterface $boqs,
        private readonly FeatureAccessService $access,
    ) {}

    /**
     * Creates a fresh BOQ (version 1) with all its line items in one
     * transaction. Amount per item is always server-computed
     * (quantity * rate) — never trusted from the client.
     */
    public function create(BoqDTO $dto, User $actor): Boq
    {
        // A BOQ can start empty; lines are added afterwards.
        return DB::transaction(function () use ($dto, $actor) {
            $boq = $this->boqs->create([
                'project_id' => $dto->projectId,
                'lead_id' => $dto->leadId,
                'boq_code' => $this->boqs->nextBoqCode(),
                'title' => $dto->title,
                'description' => $dto->description,
                'version' => 1,
                'status' => 'draft',
                'created_by' => $actor->id,
            ]);

            $boq->items()->createMany(array_map(fn ($item) => $item->toArray(), $dto->items));

            return $boq->fresh('items');
        });
    }

    /**
     * Creates a new version of an existing BOQ (same boq_code, version + 1),
     * copying the item structure so the estimator can amend it. This is
     * how "Revision Management" from the proposal works underneath.
     */
    public function createRevision(Boq $original, BoqDTO $dto, User $actor): Boq
    {
        $nextVersion = $this->boqs->latestVersionFor($original->boq_code) + 1;
        $original->loadMissing('items');

        return DB::transaction(function () use ($original, $dto, $actor, $nextVersion) {
            $boq = $this->boqs->create([
                'project_id' => $dto->projectId ?? $original->project_id,
                'lead_id' => $dto->leadId ?? $original->lead_id,
                'boq_code' => $original->boq_code,
                'title' => $dto->title ?? $original->title,
                'description' => $dto->description ?? $original->description,
                'version' => $nextVersion,
                'status' => 'draft',
                'created_by' => $actor->id,
            ]);

            // No lines sent: the revision starts as a copy of the original's lines.
            $lines = $dto->items
                ? array_map(fn ($item) => $item->toArray(), $dto->items)
                : $original->items->map(fn ($i) => $i->only(['boq_item_master_id', 'item_code', 'description', 'category', 'unit', 'quantity', 'rate', 'amount', 'notes']))->all();
            $boq->items()->createMany($lines);

            return $boq->fresh('items');
        });
    }

    /** Details of a BOQ can change until it is approved; after that a revision is the way to amend it. */
    public function assertEditable(Boq $boq): void
    {
        if ($boq->status === 'approved') {
            throw ValidationException::withMessages(['status' => 'This BOQ is approved and locked. Create a revision to change it.']);
        }
    }

    public function update(Boq $boq, array $data): Boq
    {
        $this->assertEditable($boq);

        return $this->boqs->update($boq, $data);
    }

    public function delete(Boq $boq): void
    {
        $this->assertEditable($boq);

        // A BOQ that already feeds a budget or an estimate must stay as a record.
        if (DB::table('budgets')->where('boq_id', $boq->id)->exists()) {
            throw ValidationException::withMessages(['boq' => 'This BOQ is used by a budget and cannot be deleted.']);
        }

        DB::transaction(function () use ($boq) {
            $boq->items()->delete();
            $boq->delete();
        });
    }

    public function addItem(Boq $boq, array $line): \App\Modules\Company\Estimation\Models\BoqItem
    {
        $this->assertEditable($boq);

        return $boq->items()->create(\App\Modules\Company\Estimation\DTOs\BoqItemDTO::fromArray($line)->toArray());
    }

    public function updateItem(\App\Modules\Company\Estimation\Models\BoqItem $item, array $line): \App\Modules\Company\Estimation\Models\BoqItem
    {
        $this->assertEditable($item->boq);
        $merged = array_merge($item->only(['item_code', 'description', 'category', 'unit', 'quantity', 'rate', 'notes', 'boq_item_master_id']), $line);
        $item->update(\App\Modules\Company\Estimation\DTOs\BoqItemDTO::fromArray($merged)->toArray());

        return $item->fresh();
    }

    public function deleteItem(\App\Modules\Company\Estimation\Models\BoqItem $item): void
    {
        $this->assertEditable($item->boq);
        $item->delete();
    }

    public function approve(Boq $boq, bool $viaWorkflow = false): Boq
    {
        // When a BOQ approval workflow is configured, approval has to go through it.
        if (! $viaWorkflow && DB::table('approval_workflows')->where('reference_type', 'boq')->where('is_active', true)->whereNull('deleted_at')->exists()) {
            throw ValidationException::withMessages(['status' => 'BOQs are approved through the approval workflow. Use "Send for approval".']);
        }
        if (! $boq->project_id && ! $boq->lead_id) {
            throw ValidationException::withMessages(['status' => 'Link this BOQ to a project or a lead before approving it.']);
        }

        if ($boq->status === 'approved') {
            throw ValidationException::withMessages(['status' => 'This BOQ is already approved.']);
        }
        if (! $boq->items()->exists()) {
            throw ValidationException::withMessages(['status' => 'Add at least one line before approving this BOQ.']);
        }

        return $this->boqs->update($boq, ['status' => 'approved']);
    }

    public function find(int $id): Boq
    {
        return $this->boqs->findOrFail($id);
    }

    public function list(array $filters)
    {
        return $this->boqs->paginate($filters);
    }

    /**
     * Rate Analysis and Vendor Rate Comparison are logged only if their
     * feature is on — mirrors LeadActivityService's per-type gate in CRM.
     */
    public function attachRateAnalysis(int $boqItemId, array $analysisDetails, string $effectiveDate): void
    {
        if (! $this->access->isFeatureEnabled('ESTIMATION.RATE_ANALYSIS')) {
            throw ValidationException::withMessages(['feature' => 'Rate Analysis is not enabled for this account.']);
        }

        DB::table('rate_analysis')->insert([
            'boq_item_id' => $boqItemId,
            'analysis_details' => json_encode($analysisDetails),
            'effective_date' => $effectiveDate,
        ]);
    }

    public function attachVendorRateComparison(int $boqItemId, int $vendorId, float $quotedRate, string $quoteDate): void
    {
        if (! $this->access->isFeatureEnabled('ESTIMATION.VENDOR_RATE_COMPARISON')) {
            throw ValidationException::withMessages(['feature' => 'Vendor Rate Comparison is not enabled for this account.']);
        }

        DB::table('vendor_rate_comparisons')->insert([
            'boq_item_id' => $boqItemId,
            'vendor_id' => $vendorId,
            'quoted_rate' => $quotedRate,
            'quote_date' => $quoteDate,
        ]);
    }
}
