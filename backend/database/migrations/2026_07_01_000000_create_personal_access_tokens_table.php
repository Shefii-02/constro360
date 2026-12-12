<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Laravel Sanctum's token table — required for the Bearer token auth every
 * frontend api slice assumes (Authorization header). Ships with Sanctum's
 * own install command normally; added explicitly here since this project
 * was scaffolded module-by-module rather than via a full `laravel new` +
 * `php artisan install:api`. Dated earliest of all migrations, before even
 * `users`, since Sanctum's own migration ships that way.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('personal_access_tokens', function (Blueprint $table) {
            $table->id();
            $table->morphs('tokenable');
            $table->string('name');
            $table->string('token', 64)->unique();
            $table->text('abilities')->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('personal_access_tokens');
    }
};
