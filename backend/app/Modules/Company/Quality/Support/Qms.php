<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Support;

use Illuminate\Support\Facades\DB;

/** Shared helpers for the quality module: numbering, activity log, notifications, scoring. */
final class Qms
{
    public const OPEN = ['open', 'in_progress', 'pending_verification'];

    public static function nextNcrNo(): string
    {
        $n = (int) DB::table('ncrs')->whereYear('created_at', now()->year)->count() + 1;

        return sprintf('NCR-%d-%04d', now()->year, $n);
    }

    public static function log(string $entity, int $id, ?int $userId, string $action, ?string $remarks = null): void
    {
        DB::table('quality_activity')->insert(['entity_type' => $entity, 'entity_id' => $id, 'user_id' => $userId, 'action' => $action, 'remarks' => $remarks, 'created_at' => now(), 'updated_at' => now()]);
    }

    public static function notify(?int $userId, string $title, string $message, ?int $ncrId = null, string $priority = 'normal', ?int $by = null): void
    {
        if (! $userId || $userId === $by || ! \Illuminate\Support\Facades\Schema::hasTable('user_notifications')) { return; }
        DB::table('user_notifications')->insert(['user_id' => $userId, 'created_by' => $by, 'title' => mb_substr($title, 0, 250), 'message' => $message, 'type' => 'quality', 'priority' => $priority,
            'related_model' => $ncrId ? 'ncr' : null, 'related_id' => $ncrId, 'created_at' => now(), 'updated_at' => now()]);
    }

    /** @param array<int,array{result:string,is_mandatory?:mixed,is_critical?:mixed}> $items @return array{score:?float,result:string,failed:int,critical_failed:bool,mandatory_failed:bool} */
    public static function evaluate(array $items): array
    {
        $applicable = array_filter($items, fn ($i) => $i['result'] !== 'na');
        $passed = count(array_filter($applicable, fn ($i) => $i['result'] === 'pass'));
        $failedItems = array_filter($applicable, fn ($i) => $i['result'] === 'fail');
        $critical = (bool) array_filter($failedItems, fn ($i) => ! empty($i['is_critical']));
        $mandatory = (bool) array_filter($failedItems, fn ($i) => ! empty($i['is_mandatory']));

        return [
            'score' => count($applicable) ? round($passed / count($applicable) * 100, 2) : null,
            'result' => ($critical || $mandatory) ? 'fail' : (count($failedItems) ? 'conditional' : 'pass'),
            'failed' => count($failedItems), 'critical_failed' => $critical, 'mandatory_failed' => $mandatory,
        ];
    }
}
