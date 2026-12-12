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
        Schema::create('labour_rates', function (Blueprint $table) {
            $table->id();

            $table->foreignId('labour_type_id')
                ->constrained('labour_types')
                ->cascadeOnDelete();

            $table->decimal('rate', 15, 2);

            $table->date('effective_from');
            $table->date('effective_to')->nullable();

            $table->string('source')->nullable();
            $table->text('notes')->nullable();

            $table->string('status',50)->default('active');

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('labour_rates');
    }
};
