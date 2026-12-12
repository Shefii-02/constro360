<?php

declare(strict_types=1);

namespace App\Modules\Company\AI\Drivers;

use Anthropic\Client;
use App\Modules\Company\AI\Services\AiTools;

final class ClaudeDriver implements LlmDriver
{
    public function __construct(private readonly string $apiKey, private readonly string $model, private readonly string $effort = 'low', private readonly int $maxTokens = 4096, private readonly int $rounds = 6) {}

    public function run(string $system, array $messages, callable $exec): array
    {
        $client = new Client(apiKey: $this->apiKey);
        $reply = '';

        try {
            for ($round = 0; $round < $this->rounds; $round++) {
                // Beta endpoint so server-side refusal fallback can be requested.
                $response = $client->beta->messages->create(
                    model: $this->model,
                    maxTokens: $this->maxTokens,
                    system: $system,
                    tools: AiTools::definitions(),
                    messages: $messages,
                    outputConfig: ['effort' => $this->effort],
                    betas: ['server-side-fallback-2026-07-01'],
                    fallbacks: 'default',
                );

                if ($response->stopReason === 'refusal') {
                    return ['reply' => '', 'refused' => true];
                }

                $toolUses = [];
                $text = '';
                foreach ($response->content as $block) {
                    if ($block->type === 'tool_use') {
                        $toolUses[] = $block;
                    } elseif ($block->type === 'text') {
                        $text .= $block->text;
                    }
                }
                if ($response->stopReason !== 'tool_use' || ! $toolUses) {
                    $reply = trim($text);
                    break;
                }

                $results = [];
                foreach ($toolUses as $tu) {
                    $results[] = ['type' => 'tool_result', 'toolUseID' => $tu->id, 'content' => $exec($tu->name, is_array($tu->input) ? $tu->input : (array) $tu->input)];
                }
                $messages[] = ['role' => 'assistant', 'content' => $response->content]; // echoed unchanged (keeps thinking blocks)
                $messages[] = ['role' => 'user', 'content' => $results];                 // all results in ONE user message
            }
        } catch (\Anthropic\Core\Exceptions\AuthenticationException) {
            throw new \RuntimeException('The Claude API key was rejected. Check it in AI settings.');
        } catch (\Anthropic\Core\Exceptions\RateLimitException) {
            throw new \RuntimeException('Claude is rate-limited right now. Try again in a moment.');
        } catch (\Anthropic\Core\Exceptions\APIException $e) {
            report($e);
            throw new \RuntimeException('Claude returned an error ('.class_basename($e).'). Check the model name and your API access.');
        }

        return ['reply' => $reply, 'refused' => false];
    }
}
