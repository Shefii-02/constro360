<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('daily_progress_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->date('report_date');
            $table->foreignId('submitted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('weather', 100)->nullable();
            $table->integer('labour_count')->default(0);
            $table->text('progress_summary')->nullable();
            $table->text('issues_summary')->nullable();
            $table->enum('status', ['draft', 'submitted'])->default('draft');
            $table->timestamps();
            $table->softDeletes();

            $table->unique(
                ['project_id', 'report_date', 'submitted_by'],
                'dpr_proj_date_user_uq'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_progress_reports');
    }
};
