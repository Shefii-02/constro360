<?php

declare(strict_types=1);

namespace App\Modules\Company\AI\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\AI\Models\AiProviderSetting;
use App\Modules\Company\AI\Services\AiConfigService;
use App\Modules\Company\HR\Support\Hr;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Admin-only (Super Admin / CEO / HR Manager): choose the AI provider and manage its key + model. */
final class AiConfigController extends Controller
{
    public function __construct(private readonly AiConfigService $config) {}

    public function index(Request $request): JsonResponse
    {
        $this->authorizeAdmin($request);
        $rows = AiProviderSetting::query()->orderByRaw("FIELD(provider,'claude','gemini','openai','custom')")->get();
        $active = $this->config->active();

        return response()->json([
            'data' => $rows->map(fn ($r) => $this->config->present($r))->values(),
            'active' => $active?->provider,
            'env_claude_key' => (bool) config('ai.api_key'),
            'hints' => [
                'claude' => ['models' => ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-4-5'], 'keys_url' => 'https://console.anthropic.com/settings/keys'],
                'gemini' => ['models' => ['gemini-2.5-flash', 'gemini-2.5-pro'], 'keys_url' => 'https://aistudio.google.com/apikey'],
                'openai' => ['models' => ['gpt-4o-mini', 'gpt-4o'], 'keys_url' => 'https://platform.openai.com/api-keys'],
                'custom' => ['models' => [], 'keys_url' => null],
            ],
        ]);
    }

    public function update(Request $request, string $provider): JsonResponse
    {
        $this->authorizeAdmin($request);
        $row = AiProviderSetting::where('provider', $provider)->firstOrFail();
        $d = $request->validate([
            'api_key' => 'nullable|string|max:500',       // omitted/empty = keep the stored key
            'clear_key' => 'sometimes|boolean',
            'model' => 'nullable|string|max:120',
            'base_url' => 'nullable|url|max:255',
        ]);
        $upd = ['model' => $d['model'] ?? $row->model, 'last_test_ok' => null, 'last_test_message' => null, 'last_tested_at' => null];
        if (in_array($provider, ['openai', 'custom'], true) && array_key_exists('base_url', $d)) {
            $upd['base_url'] = $d['base_url'];
        }
        if (! empty($d['api_key'])) {
            $upd['api_key'] = trim($d['api_key']);
        } elseif (! empty($d['clear_key'])) {
            $upd['api_key'] = null;
        }
        $row->update($upd);

        // saving a key for the first time while nothing is active makes it active
        if (! AiProviderSetting::where('is_active', true)->exists() && $this->config->usable($row->fresh())) {
            $row->update(['is_active' => true]);
        }

        return response()->json(['data' => $this->config->present($row->fresh())]);
    }

    /** Pick which provider answers (null/"basic" = keyword engine only). */
    public function activate(Request $request): JsonResponse
    {
        $this->authorizeAdmin($request);
        $d = $request->validate(['provider' => 'required|in:claude,gemini,openai,custom,basic']);
        AiProviderSetting::query()->update(['is_active' => false]);
        if ($d['provider'] !== 'basic') {
            $row = AiProviderSetting::where('provider', $d['provider'])->firstOrFail();
            abort_unless($this->config->usable($row), 422, 'Add an API key (and model / base URL for a custom endpoint) before activating this provider.');
            $row->update(['is_active' => true]);
        }

        return response()->json(['active' => $d['provider'] === 'basic' ? null : $d['provider']]);
    }

    /** Make one tiny call to verify the key, model and network path. */
    public function test(Request $request, string $provider): JsonResponse
    {
        $this->authorizeAdmin($request);
        $row = AiProviderSetting::where('provider', $provider)->firstOrFail();
        abort_unless($this->config->usable($row), 422, 'Save an API key first.');

        $t0 = microtime(true);
        try {
            $r = $this->config->driver($row)->run('You are a connectivity test. Reply with exactly the word: ok', [['role' => 'user', 'content' => 'ping']], fn () => '{}');
            $ok = ! $r['refused'] && trim($r['reply']) !== '';
            $msg = $ok ? 'Connected — replied in '.round((microtime(true) - $t0) * 1000).' ms.' : 'The provider answered but returned no text.';
        } catch (\Throwable $e) {
            $ok = false;
            $msg = $e instanceof \RuntimeException ? $e->getMessage() : 'Test failed: '.class_basename($e);
            if (! $e instanceof \RuntimeException) { report($e); }
        }
        $row->update(['last_tested_at' => now(), 'last_test_ok' => $ok, 'last_test_message' => mb_substr($msg, 0, 250)]);

        return response()->json(['ok' => $ok, 'message' => $msg, 'data' => $this->config->present($row->fresh())]);
    }

    private function authorizeAdmin(Request $request): void
    {
        abort_unless(Hr::isAdmin($request->user()), 403, 'Only Super Admin, CEO or HR Manager can manage AI settings.');
    }
}
