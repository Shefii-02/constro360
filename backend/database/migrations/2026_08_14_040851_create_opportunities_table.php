<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('opportunities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->nullable()->constrained('clients')->cascadeOnDelete();
            $table->foreignId('lead_id')->nullable()->constrained('leads')->nullOnDelete();
            $table->string('opportunity_number')->unique();
            $table->string('title');
            $table->string('project_type')->nullable();
            $table->string('location')->nullable();
            $table->decimal('estimated_area', 12, 2)->nullable();
            $table->decimal('estimated_value', 14, 2)->nullable();
            $table->date('expected_start_date')->nullable();
            $table->enum('status', ['open', 'won', 'lost'])->default('open');
            // Free-text stage label ("Site Visit Completed", "Negotiation", ...)
            // rather than a fixed enum — the stage list in the mockup reads
            // like something that'll keep growing. Lock it to an enum instead
            // if you'd rather constrain it.
            $table->string('stage')->nullable();
            $table->unsignedTinyInteger('probability')->nullable(); // 0-100
            $table->unsignedBigInteger('assigned_to')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('assigned_to')->references('id')->on('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('opportunities');
    }
};
