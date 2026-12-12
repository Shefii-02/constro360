<?php

declare(strict_types=1);

namespace App\Modules\Company\AI\Drivers;

use App\Modules\Company\AI\Services\AiTools;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

/** Google Gemini via the Generative Language REST API (function calling). */
final class GeminiDriver implements LlmDriver
{
    public function __construct(private readonly string $apiKey, private readonly string $model, private readonly int $rounds = 6) {}

    public function run(string $system, array $messages, callable $exec): array
    {
        $contents = array_map(fn ($m) => ['role' => $m['role'] === 'assistant' ? 'model' : 'user', 'parts' => [['text' => (string) $m['content']]]], $messages);
        $decls = array_map(function ($t) {
            $d = ['name' => $t['name'], 'description' => $t['description']];
            $props = (array) ($t['inputSchema']['properties'] ?? []);
            if ($props) {                                   // Gemini rejects an empty parameters object
                $d['parameters'] = $this->schema($t['inputSchema']);
            }

            return $d;
        }, AiTools::definitions());

        for ($round = 0; $round < $this->rounds; $round++) {
            try {
                $res = Http::timeout(60)->withHeaders(['x-goog-api-key' => $this->apiKey])->acceptJson()->post(
                    'https://generativelanguage.googleapis.com/v1beta/models/'.rawurlencode($this->model).':generateContent',
                    [
                        'systemInstruction' => ['parts' => [['text' => $system]]],
                        'contents' => $contents,
                        'tools' => [['functionDeclarations' => $decls]],
                        'generationConfig' => ['maxOutputTokens' => 4096],
                    ],
                );
            } catch (ConnectionException) {
                throw new \RuntimeException('Could not reach the Gemini API (network).');
            }

            if ($res->failed()) {
                $msg = (string) ($res->json('error.message') ?? $res->body());
                if (in_array($res->status(), [400, 401, 403], true) && stripos($msg, 'api key') !== false) {
                    throw new \RuntimeException('The Gemini API key was rejected. Check it in AI settings.');
                }
                if ($res->status() === 404) {
                    throw new \RuntimeException("Gemini model “{$this->model}” was not found. Change the model name in AI settings.");
                }
                if ($res->status() === 429) {
                    throw new \RuntimeException('Gemini is rate-limited / out of quota right now.');
                }
                throw new \RuntimeException('Gemini error: '.mb_substr($msg, 0, 200));
            }

            $cand = $res->json('candidates.0');
            if (! $cand) {
                return ['reply' => '', 'refused' => true]; // blocked by safety settings (promptFeedback)
            }
            $content = $cand['content'] ?? ['role' => 'model', 'parts' => []];
            $parts = $content['parts'] ?? [];
            $calls = array_values(array_filter($parts, fn ($p) => isset($p['functionCall'])));

            if (! $calls) {
                $text = trim(implode('', array_map(fn ($p) => $p['text'] ?? '', array_filter($parts, fn ($p) => empty($p['thought'])))));

                return ['reply' => $text, 'refused' => ($cand['finishReason'] ?? '') === 'SAFETY' && $text === ''];
            }

            $contents[] = $content; // echo the model turn back as-is (keeps thought signatures)
            $responses = [];
            foreach ($calls as $p) {
                $fc = $p['functionCall'];
                $out = $exec((string) $fc['name'], (array) ($fc['args'] ?? []));
                $responses[] = ['functionResponse' => ['name' => $fc['name'], 'response' => ['result' => json_decode($out, true) ?? $out]]];
            }
            $contents[] = ['role' => 'user', 'parts' => $responses];
        }

        return ['reply' => '', 'refused' => false];
    }

    /** JSON-schema -> Gemini's OpenAPI subset (upper-case type names). */
    private function schema(array $s): array
    {
        $out = ['type' => strtoupper((string) ($s['type'] ?? 'object'))];
        if (isset($s['description'])) { $out['description'] = $s['description']; }
        if (isset($s['enum'])) { $out['enum'] = $s['enum']; }
        if (isset($s['properties'])) {
            foreach ((array) $s['properties'] as $k => $v) { $out['properties'][$k] = $this->schema((array) $v); }
        }
        if (! empty($s['required'])) { $out['required'] = $s['required']; }

        return $out;
    }
}
