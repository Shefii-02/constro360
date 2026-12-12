<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Extends the `proposals` stub (migration 000016, created early because
 * Project Execution needed the table to exist) with the real Proposal
 * Management schema. This is the "extend, not replace" pattern promised in
 * the README — the stub's columns (lead_id, boq_id, proposal_code, status,
 * created_at) stay as-is; this adds what full Proposal Management needs.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('proposals', function (Blueprint $table) {
            $table->unsignedInteger('version')->default(1)->after('proposal_code');
            $table->text('scope_of_work')->nullable()->after('version');
            $table->json('commercial_summary')->nullable()->after('scope_of_work');
            $table->foreignId('created_by')->nullable()->after('status')->constrained('users')->nullOnDelete();

            $table->unique(['proposal_code', 'version']);
        });
    }

    public function down(): void
    {
        Schema::table('proposals', function (Blueprint $table) {
            $table->dropUnique(['proposal_code', 'version']);
            $table->dropForeign(['created_by']);
            $table->dropColumn(['version', 'scope_of_work', 'commercial_summary', 'created_by']);
        });
    }
};
