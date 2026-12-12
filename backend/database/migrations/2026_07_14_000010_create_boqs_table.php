<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('boqs', function (Blueprint $table) {
            $table->id();
            // project_id: no FK yet — `projects` table arrives with Module 4.
            $table->unsignedBigInteger('project_id')->nullable();
            $table->foreignId('lead_id')->nullable()->constrained('leads')->nullOnDelete();
            $table->string('boq_code', 30);
            $table->unsignedInteger('version')->default(1);
            $table->enum('status', ['draft', 'approved'])->default('draft');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();

            $table->timestamps();
            $table->softDeletes();
            $table->unique(['boq_code', 'version']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('boqs');
    }
};
