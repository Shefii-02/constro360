<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_valuations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('material_id')->constrained('material_master');
            $table->foreignId('project_id')->constrained('projects');
            $table->string('valuation_method', 30);
            $table->decimal('unit_cost', 14, 2);
            $table->decimal('total_value', 16, 2);
            $table->date('as_of_date');
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_valuations');
    }
};
