<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('equipment_assets', function (Blueprint $table) {
            $table->string('registration_no', 30)->nullable()->after('name');
            $table->string('make_model', 150)->nullable()->after('registration_no');
            $table->unsignedSmallInteger('manufacture_year')->nullable()->after('make_model');
            $table->date('purchase_date')->nullable()->after('ownership_type');
            $table->decimal('purchase_cost', 16, 2)->nullable()->after('purchase_date');
            $table->enum('fuel_type', ['diesel', 'petrol', 'electric', 'none'])->default('diesel')->after('purchase_cost');
            $table->enum('meter_unit', ['hours', 'km'])->default('hours')->after('fuel_type');
            $table->decimal('current_meter', 12, 1)->default(0)->after('meter_unit');
        });

        Schema::create('equipment_operators', function (Blueprint $table) {
            $table->id();
            $table->foreignId('equipment_id')->constrained('equipment_assets')->cascadeOnDelete();
            $table->foreignId('labourer_id')->nullable()->constrained('labourers')->nullOnDelete();
            $table->string('operator_name', 150);
            $table->string('licence_no', 60)->nullable();
            $table->date('from_date');
            $table->date('to_date')->nullable();
            $table->timestamps();
        });

        Schema::create('equipment_usage_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('equipment_id')->constrained('equipment_assets')->cascadeOnDelete();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->date('log_date');
            $table->decimal('start_meter', 12, 1);
            $table->decimal('end_meter', 12, 1);
            $table->decimal('idle_hours', 6, 2)->default(0);
            $table->string('operator_name', 150)->nullable();
            $table->string('work_description', 500)->nullable();
            $table->foreignId('logged_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['equipment_id', 'log_date']);
        });

        Schema::create('equipment_fuel_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('equipment_id')->constrained('equipment_assets')->cascadeOnDelete();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->date('log_date');
            $table->decimal('quantity', 10, 2); // litres (or kWh for electric)
            $table->decimal('rate', 10, 2);
            $table->decimal('amount', 14, 2);
            $table->decimal('meter_reading', 12, 1)->nullable();
            $table->string('vendor', 150)->nullable();
            $table->foreignId('filled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['equipment_id', 'log_date']);
        });

        Schema::create('maintenance_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('equipment_id')->constrained('equipment_assets')->cascadeOnDelete();
            $table->string('task', 200); // e.g. "Engine oil & filter change"
            $table->enum('interval_type', ['days', 'meter']);
            $table->unsignedInteger('interval_value');
            $table->date('last_done_date')->nullable();
            $table->decimal('last_done_meter', 12, 1)->nullable();
            $table->date('next_due_date')->nullable();
            $table->decimal('next_due_meter', 12, 1)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('maintenance_records', function (Blueprint $table) {
            $table->id();
            $table->string('job_no', 30)->unique();
            $table->foreignId('equipment_id')->constrained('equipment_assets')->cascadeOnDelete();
            $table->foreignId('maintenance_schedule_id')->nullable()->constrained()->nullOnDelete();
            $table->enum('type', ['preventive', 'corrective', 'breakdown']);
            $table->enum('status', ['open', 'in_progress', 'completed'])->default('open');
            $table->text('description');
            $table->text('work_done')->nullable();
            $table->dateTime('reported_at');
            $table->dateTime('started_at')->nullable();
            $table->dateTime('completed_at')->nullable();
            $table->decimal('meter_reading', 12, 1)->nullable();
            $table->decimal('labour_cost', 14, 2)->default(0);
            $table->decimal('parts_cost', 14, 2)->default(0);
            $table->string('vendor', 150)->nullable();
            $table->foreignId('reported_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['maintenance_records', 'maintenance_schedules', 'equipment_fuel_logs', 'equipment_usage_logs', 'equipment_operators'] as $t) {
            Schema::dropIfExists($t);
        }
        Schema::table('equipment_assets', function (Blueprint $table) {
            $table->dropColumn(['registration_no', 'make_model', 'manufacture_year', 'purchase_date', 'purchase_cost', 'fuel_type', 'meter_unit', 'current_meter']);
        });
    }
};
