<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Console;

use App\Modules\Company\ApprovalWorkflow\Support\ApprovalEngine;
use Illuminate\Console\Command;

/** Sends reminders and escalates approvals that missed their SLA. Scheduled hourly. */
final class ProcessApprovals extends Command
{
    protected $signature = 'approvals:process';

    protected $description = 'Send approval reminders and escalate overdue approvals';

    public function handle(ApprovalEngine $engine): int
    {
        $r = $engine->process();
        $this->info("Reminded {$r['reminded']}, escalated {$r['escalated']}.");

        return self::SUCCESS;
    }
}
