<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('lead_follow_ups', function (Blueprint $table) {
            $table->id();

            $table->foreignId('lead_id')
                ->constrained('leads')
                ->cascadeOnDelete();

            $table->foreignId('assigned_to')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->enum('type', [
                'call',
                'whatsapp',
                'email',
                'meeting',
                'site_visit',
                'boq',
                'estimate',
                'proposal',
                'other',
            ]);

            $table->string('subject');

            $table->text('notes')->nullable();

            $table->dateTime('scheduled_at');

            $table->dateTime('completed_at')->nullable();

            $table->enum('status', [
                'pending',
                'completed',
                'cancelled',
                'overdue',
            ])->default('pending');

            $table->boolean('reminder_enabled')->default(true);

            $table->dateTime('reminder_at')->nullable();

            $table->text('outcome')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index(['lead_id', 'status']);
            $table->index(['assigned_to', 'scheduled_at']);
            $table->index('reminder_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('lead_follow_ups');
    }
};
