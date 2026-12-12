<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cost_forecasts', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('project_id'); // FK added once `projects` exists
            $table->date('forecast_date');
            $table->decimal('projected_cost', 16, 2);
            $table->text('variance_notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cost_forecasts');
    }
};
