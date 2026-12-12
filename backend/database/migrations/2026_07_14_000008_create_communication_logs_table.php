<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('communication_logs', function (Blueprint $table) {
            $table->id();
            $table->enum('subject_type', ['lead', 'client']);
            $table->unsignedBigInteger('subject_id'); // polymorphic — no FK, see subject_type
            $table->enum('channel', ['call', 'email', 'whatsapp', 'sms']);
            $table->enum('direction', ['inbound', 'outbound']);
            $table->text('summary');
            $table->integer('duration_seconds')->nullable();
            $table->foreignId('logged_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('logged_at')->useCurrent();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('communication_logs');
    }
};
