<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('estimates', function (Blueprint $table) {
            $table->id();
            // ASSUMPTION: `boqs` already exists (referenced in your app nav as
            // "Estimation — BOQs"). Rename the referenced table below if it's
            // actually called something else.
            $table->foreignId('boq_id')->nullable()->constrained('boqs')->cascadeOnDelete();
            $table->string('estimate_number')->unique();
            $table->unsignedInteger('version')->default(1);
            $table->enum('status', ['draft', 'approved', 'cancelled'])->default('draft');
            $table->decimal('material_cost', 14, 2)->default(0);
            $table->decimal('labour_cost', 14, 2)->default(0);
            $table->decimal('equipment_cost', 14, 2)->default(0);
            $table->decimal('subcontractor_cost', 14, 2)->default(0);
            $table->decimal('other_cost', 14, 2)->default(0);
            $table->decimal('overhead_amount', 14, 2)->default(0);
            $table->decimal('contingency_amount', 14, 2)->default(0);
            $table->decimal('profit_amount', 14, 2)->default(0);
            $table->decimal('total_cost', 14, 2)->default(0);
            $table->decimal('selling_price', 14, 2)->default(0);
            $table->text('notes')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('created_by')->references('id')->on('users')->nullOnDelete();
            // One version number per BOQ — stops two "v2"s existing on the same BOQ.
            $table->unique(['boq_id', 'version']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('estimates');
    }
};
