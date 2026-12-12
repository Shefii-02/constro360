<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * MINIMAL STUB — same reasoning as the vendors stub (migration 000009).
 * Module 4 (Project Execution) needs `projects.proposal_id` to reference a
 * real table. Full Proposal Management (Module 3: revisions, approvals,
 * digital acceptance) will extend this table with ALTER statements when
 * that module is built — not duplicating the full schema here.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('proposals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lead_id')->nullable()->constrained('leads')->nullOnDelete();
            $table->foreignId('boq_id')->nullable()->constrained('boqs')->nullOnDelete();
            $table->string('proposal_code', 30)->nullable();
            $table->enum('status', ['draft', 'sent', 'approved', 'rejected'])->default('draft');

            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('proposals');
    }
};
