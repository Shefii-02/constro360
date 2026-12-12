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
        Schema::create('site_visits', function (Blueprint $table) {
            $table->id();

            // CRM relationship
            $table->foreignId('lead_id')
                ->constrained('leads')
                ->cascadeOnDelete();

            $table->foreignId('opportunity_id')
                ->nullable()
                ->constrained('opportunities')
                ->nullOnDelete();

            // Visit details
            $table->string('visit_code')->unique();

            $table->date('visit_date');
            $table->time('visit_time')->nullable();

            $table->string('location')->nullable();
            $table->text('site_address')->nullable();

            // Person who visited from your company
            $table->foreignId('assigned_to')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            // Client-side contact
            $table->string('contact_name')->nullable();
            $table->string('contact_phone')->nullable();

            // Visit purpose/result
            $table->enum('visit_type', [
                'initial_visit',
                'measurement',
                'technical_inspection',
                'follow_up',
                'other',
            ])->default('initial_visit');

            $table->enum('status', [
                'scheduled',
                'completed',
                'cancelled',
                'rescheduled',
            ])->default('scheduled');

            $table->text('purpose')->nullable();
            $table->text('site_observations')->nullable();
            $table->text('requirements')->nullable();
            $table->text('notes')->nullable();

            // Measurement / technical information
            $table->decimal('site_area', 12, 2)->nullable();
            $table->string('site_area_unit')->nullable(); // sqft, sqm, acre, etc.

            // Follow-up after visit
            $table->date('next_follow_up_date')->nullable();
            $table->text('follow_up_notes')->nullable();

            // Created by
            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();
            $table->softDeletes();

            $table->index(['lead_id', 'status']);
            $table->index(['opportunity_id']);
            $table->index(['visit_date']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('site_visits');
    }
};
