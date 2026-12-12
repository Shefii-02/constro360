<?php

declare(strict_types=1);

namespace App\Modules\Company\AI\Drivers;

use App\Modules\Company\AI\Services\AiTools;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

/** OpenAI Chat Completions with tool calls. Works with any OpenAI-compatible endpoint via base_url (Azure/OpenRouter/Groq/DeepSeek/Ollama/vLLM…). */
final class OpenAiDriver implements LlmDriver
{
    public function __construct(private readonly ?string $apiKey, private readonly string $model, private readonly string $baseUrl = 'https://api.openai.com/v1', private readonly string $label = 'OpenAI', private readonly int $rounds = 6) {}

    public function run(string $system, array $messages, callable $exec): array
    {
        $msgs = [['role' => 'system', 'content' => $system]];
        foreach ($messages as $m) {
            $msgs[] = ['role' => $m['role'], 'content' => (string) $m['content']];
        }
        $tools = array_map(fn ($t) => ['type' => 'function', 'function' => [
            'name' => $t['name'], 'description' => $t['description'],
            'parameters' => $t['inputSchema'],
        ]], AiTools::definitions());

        for ($round = 0; $round < $this->rounds; $round++) {
            try {
                $req = Http::timeout(90)->acceptJson();
                if ($this->apiKey) {
                    $req = $req->withToken($this->apiKey);
                }
                $res = $req->post(rtrim($this->baseUrl, '/').'/chat/completions', ['model' => $this->model, 'messages' => $msgs, 'tools' => $tools]);
            } catch (ConnectionException) {
                throw new \RuntimeException("Could not reach {$this->label} at {$this->baseUrl} (network).");
            }

            if ($res->failed()) {
                $msg = (string) ($res->json('error.message') ?? $res->body());
                if ($res->status() === 401 || $res->status() === 403) {
                    throw new \RuntimeException("The {$this->label} API key was rejected. Check it in AI settings.");
                }
                if ($res->status() === 404) {
                    throw new \RuntimeException("{$this->label} model “{$this->model}” (or the base URL) was not found. Check AI settings.");
                }
                if ($res->status() === 429) {
                    throw new \RuntimeException("{$this->label} is rate-limited / out of quota right now.");
                }
                throw new \RuntimeException("{$this->label} error: ".mb_substr($msg, 0, 200));
            }

            $choice = $res->json('choices.0');
            $message = $choice['message'] ?? [];
            $calls = $message['tool_calls'] ?? [];

            if (! $calls) {
                $text = trim((string) ($message['content'] ?? ''));

                return ['reply' => $text, 'refused' => ! empty($message['refusal']) && $text === ''];
            }

            $msgs[] = ['role' => 'assistant', 'content' => $message['content'] ?? null, 'tool_calls' => $calls];
            foreach ($calls as $c) {
                $args = json_decode((string) ($c['function']['arguments'] ?? '{}'), true) ?: [];
                $msgs[] = ['role' => 'tool', 'tool_call_id' => $c['id'], 'content' => $exec((string) $c['function']['name'], $args)];
            }
        }

        return ['reply' => '', 'refused' => false];
    }
}
