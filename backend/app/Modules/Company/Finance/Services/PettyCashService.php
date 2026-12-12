<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Services;

use App\Models\User;
use App\Modules\Company\Finance\Models\PettyCash;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Per-project petty cash ledger. "fund" adds cash to the site imprest,
 * "expense" spends it, "return" sends unused cash back to head office.
 * Spends and returns can never take the balance below zero.
 */
final class PettyCashService
{
    public function balance(int $projectId): float
    {
        $row = PettyCash::query()->where('project_id', $projectId)
            ->selectRaw("COALESCE(SUM(CASE WHEN type = 'fund' THEN amount ELSE -amount END), 0) as bal")
            ->first();

        return round((float) $row->bal, 2);
    }

    public function record(array $data, User $actor): PettyCash
    {
        return DB::transaction(function () use ($data, $actor) {
            // Serialize ledger writes per project so concurrent spends can't overdraw.
            DB::table('projects')->where('id', $data['project_id'])->lockForUpdate()->first();

            if ($data['type'] !== 'fund') {
                $balance = $this->balance((int) $data['project_id']);
                if ((float) $data['amount'] > $balance + 1e-9) {
                    throw ValidationException::withMessages([
                        'amount' => sprintf('Petty cash balance is only %.2f.', $balance),
                    ]);
                }
            }

            $prefix = ['fund' => 'PCF', 'expense' => 'PCV', 'return' => 'PCR'][$data['type']];
            $seq = PettyCash::query()->where('type', $data['type'])->whereYear('created_at', now()->year)->count() + 1;

            return PettyCash::query()->create($data + [
                'voucher_no' => sprintf('%s-%d-%04d', $prefix, now()->year, $seq),
                'handled_by' => $actor->id,
            ]);
        });
    }
}
