<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('ai_provider_settings', function (Blueprint $t) {
            $t->id();
            $t->string('provider', 20)->unique();      // claude | gemini | openai | custom
            $t->text('api_key')->nullable();           // encrypted at rest (model cast)
            $t->string('model', 120)->nullable();
            $t->string('base_url', 255)->nullable();   // openai / custom (OpenAI-compatible endpoints)
            $t->boolean('is_active')->default(false);  // exactly one active provider
            $t->timestamp('last_tested_at')->nullable();
            $t->boolean('last_test_ok')->nullable();
            $t->string('last_test_message', 255)->nullable();
            $t->timestamps();
        });

        foreach ([['claude', 'claude-opus-5-5', null], ['gemini', 'gemini-2.5-flash', null], ['openai', 'gpt-4o-mini', 'https://api.openai.com/v1'], ['custom', null, null]] as [$p, $m, $u]) {
            DB::table('ai_provider_settings')->insert(['provider' => $p, 'model' => $m, 'base_url' => $u, 'created_at' => now(), 'updated_at' => now()]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_provider_settings');
    }
};
