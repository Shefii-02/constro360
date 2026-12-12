<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Services;

use App\Modules\Company\Mobile\Models\PushNotificationLog;

/**
 * Logging only — does NOT call FCM/APNs. A real send would happen in a
 * queued job that reads DeviceToken rows for the target user, calls the
 * push provider's API, then records the outcome here via record().
 */
final class PushNotificationService
{
    public function record(int $userId, string $title, string $body, array $data, bool $success): PushNotificationLog
    {
        return PushNotificationLog::query()->create([
            'user_id' => $userId,
            'title' => $title,
            'body' => $body,
            'data' => $data,
            'sent_at' => now(),
            'status' => $success ? 'sent' : 'failed',
        ]);
    }
}
