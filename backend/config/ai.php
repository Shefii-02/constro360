<?php

return [
    // Leave ANTHROPIC_API_KEY empty to run the built-in keyword assistant (English only, no key needed).
    'api_key' => env('ANTHROPIC_API_KEY'),
    'model' => env('AI_MODEL', 'claude-opus-5-5'),
    // Chat is latency-sensitive; "low" effort keeps answers fast. Raise to medium/high for deeper analysis.
    'effort' => env('AI_EFFORT', 'low'),
    'max_tokens' => (int) env('AI_MAX_TOKENS', 4096),
    'max_tool_rounds' => 6,
];
