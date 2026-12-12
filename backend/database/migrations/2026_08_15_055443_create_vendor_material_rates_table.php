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
        Schema::create('vendor_material_rates', function (Blueprint $table) {
            $table->id();

            $table->foreignId('vendor_id')
                ->constrained('vendors')
                ->cascadeOnDelete();

            $table->foreignId('material_id')
                ->constrained('materials')
                ->cascadeOnDelete();

            $table->decimal('rate', 15, 2);

            $table->date('effective_from');
            $table->date('effective_to')->nullable();

            $table->string('source')->nullable();
            $table->text('notes')->nullable();

            $table->boolean('status')->default(true);

            $table->timestamps();

            $table->index(['vendor_id', 'material_id']);
            $table->index(['material_id', 'effective_from']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('vendor_material_rates');
    }
};
