<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // The EstimateItem model (line-level cost split) had no table, so loading an estimate with its lines failed.
        Schema::create('estimate_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('estimate_id')->constrained('estimates')->cascadeOnDelete();
            $t->foreignId('boq_item_id')->nullable()->constrained('boq_items')->nullOnDelete();
            foreach (['material_rate', 'material_amount', 'labour_rate', 'labour_amount', 'equipment_rate', 'equipment_amount', 'subcontractor_amount', 'other_amount', 'total_cost'] as $c) {
                $t->decimal($c, 14, 2)->default(0);
            }
            $t->string('remarks', 500)->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('estimate_items');
    }
};
