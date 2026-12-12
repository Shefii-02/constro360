<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Services;

use App\Models\User;
use App\Modules\Company\Mobile\Models\DeviceToken;

final class DeviceTokenService
{
    public function register(User $user, string $fcmToken, string $platform): DeviceToken
    {
        // A device re-registering (app reinstall, token refresh) updates
        // its existing row rather than accumulating duplicates.
        return DeviceToken::query()->updateOrCreate(
            ['user_id' => $user->id, 'fcm_token' => $fcmToken],
            ['platform' => $platform, 'registered_at' => now()]
        );
    }

    public function unregister(User $user, string $fcmToken): void
    {
        DeviceToken::query()->where('user_id', $user->id)->where('fcm_token', $fcmToken)->delete();
    }
}
