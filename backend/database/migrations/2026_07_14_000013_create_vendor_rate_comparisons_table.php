<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vendor_rate_comparisons', function (Blueprint $table) {
            $table->id();
            $table->foreignId('boq_item_id')->constrained('boq_items')->cascadeOnDelete();
            $table->foreignId('vendor_id')->constrained('vendors');
            $table->decimal('quoted_rate', 14, 2);
            $table->date('quote_date');
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vendor_rate_comparisons');
    }
};
