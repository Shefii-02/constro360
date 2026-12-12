<?php

declare(strict_types=1);

namespace App\Modules\Company\AI\Services;

use App\Modules\Company\AI\Drivers\ClaudeDriver;
use App\Modules\Company\AI\Drivers\GeminiDriver;
use App\Modules\Company\AI\Drivers\LlmDriver;
use App\Modules\Company\AI\Drivers\OpenAiDriver;
use App\Modules\Company\AI\Models\AiProviderSetting;

/** Which provider answers, and with what key/model. Admin-managed in the DB; `ANTHROPIC_API_KEY` in .env still works as a Claude fallback. */
final class AiConfigService
{
    public const LABELS = ['claude' => 'Claude (Anthropic)', 'gemini' => 'Gemini (Google)', 'openai' => 'OpenAI', 'custom' => 'Custom (OpenAI-compatible)'];

    /** The provider row to use, or null for basic (keyword) mode. */
    public function active(): ?AiProviderSetting
    {
        $row = AiProviderSetting::query()->where('is_active', true)->first();
        if ($row && $this->usable($row)) {
            return $row;
        }
        // env fallback: a Claude key in .env and nothing explicitly active
        if (! $row && config('ai.api_key')) {
            return new AiProviderSetting(['provider' => 'claude', 'api_key' => config('ai.api_key'), 'model' => config('ai.model'), 'is_active' => true]);
        }

        return null;
    }

    public function usable(AiProviderSetting $s): bool
    {
        return match ($s->provider) {
            'custom' => (bool) ($s->base_url && $s->model),
            default => (bool) $s->api_key,
        };
    }

    public function driver(AiProviderSetting $s): LlmDriver
    {
        $rounds = (int) config('ai.max_tool_rounds', 6);

        return match ($s->provider) {
            'claude' => new ClaudeDriver((string) $s->api_key, (string) ($s->model ?: config('ai.model')), (string) config('ai.effort', 'low'), (int) config('ai.max_tokens', 4096), $rounds),
            'gemini' => new GeminiDriver((string) $s->api_key, (string) ($s->model ?: 'gemini-2.5-flash'), $rounds),
            'openai' => new OpenAiDriver($s->api_key, (string) ($s->model ?: 'gpt-4o-mini'), (string) ($s->base_url ?: 'https://api.openai.com/v1'), 'OpenAI', $rounds),
            default => new OpenAiDriver($s->api_key, (string) $s->model, (string) $s->base_url, 'The custom AI endpoint', $rounds),
        };
    }

    /** Masked view for the settings page — never returns a key. */
    public function present(AiProviderSetting $s): array
    {
        $key = $s->api_key;

        return [
            'provider' => $s->provider, 'label' => self::LABELS[$s->provider] ?? $s->provider, 'model' => $s->model, 'base_url' => $s->base_url,
            'has_key' => (bool) $key, 'key_hint' => $key ? '••••'.substr($key, -4) : null, 'is_active' => $s->is_active, 'usable' => $this->usable($s),
            'last_tested_at' => $s->last_tested_at?->toIso8601String(), 'last_test_ok' => $s->last_test_ok, 'last_test_message' => $s->last_test_message,
        ];
    }
}
