<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('warehouses', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 150);
            $table->enum('type', ['central', 'regional', 'site', 'transit']);
            $table->foreignId('parent_id')->nullable()->constrained('warehouses')->nullOnDelete();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete(); // site warehouses
            $table->string('address', 500)->nullable();
            $table->foreignId('manager_id')->nullable()->constrained('users')->nullOnDelete();
            $table->decimal('area_sqft', 12, 2)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('warehouse_bins', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained()->cascadeOnDelete();
            $table->string('code', 30);
            $table->string('zone', 50)->nullable();
            $table->string('rack', 50)->nullable();
            $table->decimal('capacity', 14, 3)->nullable(); // in stock units; null = unlimited
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->unique(['warehouse_id', 'code']);
        });

        Schema::create('warehouse_stock', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained()->cascadeOnDelete();
            $table->foreignId('material_id')->constrained('material_master');
            $table->foreignId('bin_id')->nullable()->constrained('warehouse_bins')->nullOnDelete();
            $table->decimal('quantity', 14, 3)->default(0);
            $table->decimal('avg_unit_cost', 14, 2)->default(0); // weighted average
            $table->timestamp('last_movement_at')->nullable();
            $table->timestamps();
            $table->unique(['warehouse_id', 'material_id', 'bin_id']);
        });

        Schema::create('warehouse_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained()->cascadeOnDelete();
            $table->foreignId('material_id')->constrained('material_master');
            $table->foreignId('bin_id')->nullable()->constrained('warehouse_bins')->nullOnDelete();
            $table->enum('type', ['receipt', 'dispatch', 'transfer_out', 'transfer_in', 'adjustment']);
            $table->decimal('quantity', 14, 3); // signed: + in, - out
            $table->decimal('unit_cost', 14, 2)->default(0);
            $table->decimal('balance_after', 14, 3);
            $table->string('reference_type', 50)->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete(); // dispatch destination
            $table->string('remarks', 500)->nullable();
            $table->foreignId('moved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('moved_at')->useCurrent();
            $table->timestamps();
            $table->index(['warehouse_id', 'material_id', 'moved_at']);
        });

        Schema::create('warehouse_transfers', function (Blueprint $table) {
            $table->id();
            $table->string('transfer_no', 30)->unique();
            $table->foreignId('from_warehouse_id')->constrained('warehouses');
            $table->foreignId('to_warehouse_id')->constrained('warehouses');
            $table->enum('status', ['requested', 'approved', 'rejected', 'in_transit', 'received', 'cancelled'])->default('requested');
            $table->date('needed_by')->nullable();
            $table->string('vehicle_no', 30)->nullable();
            $table->text('remarks')->nullable();
            $table->foreignId('requested_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('dispatched_at')->nullable();
            $table->timestamp('received_at')->nullable();
            $table->timestamps();
        });

        Schema::create('warehouse_transfer_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_transfer_id')->constrained()->cascadeOnDelete();
            $table->foreignId('material_id')->constrained('material_master');
            $table->decimal('quantity', 14, 3);
            $table->decimal('received_quantity', 14, 3)->nullable();
            $table->decimal('unit_cost', 14, 2)->default(0); // captured at dispatch
        });

        Schema::create('stock_reservations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained()->cascadeOnDelete();
            $table->foreignId('material_id')->constrained('material_master');
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->decimal('quantity', 14, 3);
            $table->enum('status', ['active', 'released', 'fulfilled'])->default('active');
            $table->date('needed_by')->nullable();
            $table->string('remarks', 500)->nullable();
            $table->foreignId('reserved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('stock_counts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained()->cascadeOnDelete();
            $table->date('count_date');
            $table->enum('status', ['draft', 'posted'])->default('draft');
            $table->foreignId('counted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('posted_at')->nullable();
            $table->text('remarks')->nullable();
            $table->timestamps();
        });

        Schema::create('stock_count_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stock_count_id')->constrained()->cascadeOnDelete();
            $table->foreignId('material_id')->constrained('material_master');
            $table->foreignId('bin_id')->nullable()->constrained('warehouse_bins')->nullOnDelete();
            $table->decimal('system_quantity', 14, 3);
            $table->decimal('counted_quantity', 14, 3);
        });
    }

    public function down(): void
    {
        foreach (['stock_count_items', 'stock_counts', 'stock_reservations', 'warehouse_transfer_items',
            'warehouse_transfers', 'warehouse_movements', 'warehouse_stock', 'warehouse_bins', 'warehouses'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
