<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('daily_output', function (Blueprint $table) {
            $table->id();
            $table->foreignId('labourer_id')->constrained()->cascadeOnDelete();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->foreignId('task_id')->nullable()->constrained('tasks')->nullOnDelete();
            $table->decimal('output_qty', 14, 3);
            $table->string('unit', 20)->nullable();
             $table->timestamps();
             $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_output');
    }
};
