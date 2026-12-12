<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Services;

use App\Modules\Company\DMS\DTOs\ContractDTO;
use App\Modules\Company\DMS\Models\Contract;

final class ContractService
{
    public function create(ContractDTO $dto): Contract
    {
        return Contract::query()->create([
            ...$dto->toArray(),
            'contract_number' => $this->nextContractNumber(),
        ]);
    }

    private function nextContractNumber(): string
    {
        $year = date('Y');
        $count = Contract::query()->where('contract_number', 'like', "CTR-{$year}-%")->count() + 1;

        return sprintf('CTR-%s-%04d', $year, $count);
    }
}
