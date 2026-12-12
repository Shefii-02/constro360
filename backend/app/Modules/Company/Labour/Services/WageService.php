<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Services;

use App\Modules\Company\Labour\DTOs\WageDTO;
use App\Modules\Company\Labour\Models\Wage;
use Illuminate\Validation\ValidationException;

final class WageService
{
    public function record(WageDTO $dto): Wage
    {
        return Wage::query()->create($dto->toArray());
    }

    public function markPaid(Wage $wage): Wage
    {
        if ($wage->status === 'paid') {
            throw ValidationException::withMessages(['status' => 'This wage entry is already marked paid.']);
        }

        $wage->update(['status' => 'paid', 'paid_at' => now()]);

        return $wage->fresh();
    }
}
