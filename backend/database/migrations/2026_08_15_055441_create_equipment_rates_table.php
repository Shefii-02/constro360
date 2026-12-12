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
        Schema::create('equipment_rates', function (Blueprint $table) {
            $table->id();

            $table->foreignId('equipment_id')->index();

            $table->decimal('rate', 15, 2);

            $table->date('effective_from');
            $table->date('effective_to')->nullable();

            $table->string('source')->nullable();
            $table->text('notes')->nullable();

            $table->string('status')->default('active')->nullable();

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('equipment_rates');
    }
};
