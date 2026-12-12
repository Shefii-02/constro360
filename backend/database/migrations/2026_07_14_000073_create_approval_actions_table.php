<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('approval_actions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('approval_request_id')->constrained('approval_requests')->cascadeOnDelete();
            $table->foreignId('level_id')->constrained('approval_levels');
            $table->foreignId('actor_id')->constrained('users');
            $table->enum('action', ['approved', 'rejected', 'escalated']);
            $table->timestamp('acted_at')->useCurrent();
            $table->text('remarks')->nullable();
            $table->enum('channel', ['app', 'mobile', 'email'])->default('app');
             $table->timestamps();
             $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('approval_actions');
    }
};
