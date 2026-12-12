<?php

declare(strict_types=1);

namespace App\Modules\Company\Platform\Services;

use App\Modules\Company\Platform\DTOs\IntegrationDTO;
use App\Modules\Company\Platform\Models\Integration;
use Illuminate\Support\Facades\Crypt;

/**
 * `integrations.config` holds credentials (API keys, webhook secrets) —
 * this is the one place in the whole project that touches Laravel's
 * encrypter directly, matching the "Data Encryption" line item from the
 * proposal. Encrypted at rest here; decrypted only when actually needed
 * to make an outbound call (decrypt() is deliberately not exposed
 * through the API — callers get status/type, never the raw config back).
 */
final class IntegrationService
{
    public function connect(IntegrationDTO $dto): Integration
    {
        return Integration::query()->updateOrCreate(
            ['type' => $dto->type],
            [
                'config' => ['encrypted' => Crypt::encryptString(json_encode($dto->config))],
                'status' => 'connected',
                'connected_at' => now(),
            ]
        );
    }

    public function disconnect(Integration $integration): Integration
    {
        $integration->update(['status' => 'disconnected']);

        return $integration->fresh();
    }

    /**
     * Internal use only (e.g. a queued job that actually calls WhatsApp's
     * API) — never called from a controller, so raw credentials never
     * reach an HTTP response.
     */
    public function decryptConfig(Integration $integration): array
    {
        $encrypted = $integration->config['encrypted'] ?? null;

        return $encrypted ? json_decode(Crypt::decryptString($encrypted), true) : [];
    }
}
