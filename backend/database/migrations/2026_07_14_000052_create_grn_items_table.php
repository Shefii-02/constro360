<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('grn_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('grn_id')->constrained('goods_receipt_notes')->cascadeOnDelete();
            $table->foreignId('po_item_id')->constrained('po_items');
            $table->decimal('received_qty', 14, 3);
            $table->decimal('accepted_qty', 14, 3)->default(0);
            $table->decimal('rejected_qty', 14, 3)->default(0);
             $table->timestamps();
             $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('grn_items');
    }
};
