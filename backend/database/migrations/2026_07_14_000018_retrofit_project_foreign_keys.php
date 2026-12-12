<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * `projects` now exists — retrofit the foreign keys that were left as bare
 * unsignedBigInteger columns in earlier module migrations (leads, boqs,
 * budgets, cost_forecasts) because `projects` didn't exist yet at the time.
 * This is the standard pattern for cross-module forward references in this
 * codebase: create nullable/plain column early, constrain it here once the
 * target table exists.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('leads', function (Blueprint $table) {
            $table->foreign('converted_project_id')->references('id')->on('projects')->nullOnDelete();
        });

        Schema::table('boqs', function (Blueprint $table) {
            $table->foreign('project_id')->references('id')->on('projects')->nullOnDelete();
        });

        Schema::table('budgets', function (Blueprint $table) {
            $table->foreign('project_id')->references('id')->on('projects')->nullOnDelete();
        });

        Schema::table('cost_forecasts', function (Blueprint $table) {
            $table->foreign('project_id')->references('id')->on('projects')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('leads', fn (Blueprint $table) => $table->dropForeign(['converted_project_id']));
        Schema::table('boqs', fn (Blueprint $table) => $table->dropForeign(['project_id']));
        Schema::table('budgets', fn (Blueprint $table) => $table->dropForeign(['project_id']));
        Schema::table('cost_forecasts', fn (Blueprint $table) => $table->dropForeign(['project_id']));
    }
};
