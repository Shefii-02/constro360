<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rate_analysis', function (Blueprint $table) {
            $table->id();
            $table->foreignId('boq_item_id')->constrained('boq_items')->cascadeOnDelete();
            $table->json('analysis_details')->nullable();
            $table->date('effective_date');
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rate_analysis');
    }
};
