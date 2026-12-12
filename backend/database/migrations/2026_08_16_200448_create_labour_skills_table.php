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
        Schema::create('labour_skills', function (Blueprint $table) {
            $table->id();

            $table->foreignId('labourer_id')
                ->constrained('labourers')
                ->cascadeOnDelete();

            $table->foreignId('skill_category_id')
                ->constrained('skill_categories')
                ->cascadeOnDelete();

            $table->timestamps();

            $table->unique([
                'labourer_id',
                'skill_category_id',
            ]);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('labour_skills');
    }
};
