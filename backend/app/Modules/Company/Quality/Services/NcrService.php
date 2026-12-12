<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Services;

use App\Modules\Company\Quality\Models\Inspection;
use App\Modules\Company\Quality\Models\Ncr;

final class NcrService
{
    public function raise(Inspection $inspection, string $description, string $severity = 'minor'): Ncr
    {
        return $inspection->ncrs()->create([
            'project_id' => $inspection->project_id,
            'description' => $description,
            'severity' => $severity,
            'status' => 'open',
        ]);
    }

    public function close(Ncr $ncr): Ncr
    {
        $ncr->update(['status' => 'closed']);

        return $ncr->fresh();
    }
}
