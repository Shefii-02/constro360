<?php

declare(strict_types=1);

namespace App\Modules\Company\AI\Drivers;

/** One LLM vendor. Runs the tool-use loop and returns the final reply text. */
interface LlmDriver
{
    /**
     * @param  array<int,array{role:string,content:string}>  $messages  plain-text turns, last one is the user's
     * @param  callable(string,array):string  $exec  runs a portal tool, returns a JSON string for the model
     * @return array{reply:string,refused:bool}
     *
     * @throws \RuntimeException with a user-presentable message on provider errors
     */
    public function run(string $system, array $messages, callable $exec): array;
}
