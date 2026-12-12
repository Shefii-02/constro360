<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // A to-do doesn't have to belong to a project.
        DB::statement('ALTER TABLE tasks MODIFY project_id BIGINT UNSIGNED NULL');
        Schema::table('tasks', function (Blueprint $t) {
            $t->enum('priority', ['low', 'medium', 'high'])->default('medium')->after('description');
            $t->foreignId('created_by')->nullable()->after('assigned_to')->constrained('users')->nullOnDelete();
            $t->timestamp('completed_at')->nullable();
            $t->index(['assigned_to', 'status', 'due_date']);
        });
    }

    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $t) {
            $t->dropIndex(['assigned_to', 'status', 'due_date']);
            $t->dropConstrainedForeignId('created_by');
            $t->dropColumn(['priority', 'completed_at']);
        });
    }
};
