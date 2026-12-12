<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Services;

use App\Models\User;
use App\Modules\Company\Contractor\Models\Contractor;
use App\Modules\Company\Contractor\Models\ContractorEvaluation;

final class ContractorEvaluationService
{
    public function record(Contractor $contractor, array $data, User $actor): ContractorEvaluation
    {
        return $contractor->evaluations()->create([
            ...$data,
            'evaluated_by' => $actor->id,
            'evaluated_at' => now(),
        ]);
    }
}
