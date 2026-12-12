<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Repositories\Contracts;

use App\Modules\Company\CRM\Models\Lead;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

/**
 * Contract only — Services depend on this, never on the Eloquent
 * implementation directly. Swap LeadRepository for a different persistence
 * layer later without touching Service/Controller code.
 */
interface LeadRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function find(int $id): ?Lead;

    public function findOrFail(int $id): Lead;

    public function create(array $data): Lead;

    public function update(Lead $lead, array $data): Lead;

    public function delete(Lead $lead): bool;

    public function nextLeadCode(): string;
}
