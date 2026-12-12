<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('boq_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('boq_id')->constrained('boqs')->cascadeOnDelete();
            $table->string('item_code', 30)->nullable();
            $table->string('description', 500);
            $table->enum('category', ['material', 'labour', 'equipment']);
            $table->string('unit', 20);
            $table->decimal('quantity', 14, 3);
            $table->decimal('rate', 14, 2);
            $table->decimal('amount', 16, 2);
            $table->timestamps();
             $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('boq_items');
    }
};
