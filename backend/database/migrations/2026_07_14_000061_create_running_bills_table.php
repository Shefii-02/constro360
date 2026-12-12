<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('running_bills', function (Blueprint $table) {
            $table->id();
            $table->foreignId('work_order_id')->constrained()->cascadeOnDelete();
            $table->string('bill_number', 30);
            $table->string('period', 30)->nullable();
            $table->decimal('amount_claimed', 16, 2);
            $table->decimal('amount_approved', 16, 2)->nullable();
            $table->enum('status', ['submitted', 'approved', 'paid', 'rejected'])->default('submitted');
            $table->timestamp('submitted_at')->useCurrent();
             $table->timestamps();
             $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('running_bills');
    }
};
