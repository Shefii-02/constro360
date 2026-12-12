<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // The original migration declared `$table->string('status,20')`, which
        // created a column literally named "status,20".
        if (Schema::hasColumn('labour_types', 'status,20') && ! Schema::hasColumn('labour_types', 'status')) {
            DB::statement("ALTER TABLE labour_types CHANGE `status,20` `status` VARCHAR(20) NOT NULL DEFAULT 'active'");
        } elseif (! Schema::hasColumn('labour_types', 'status')) {
            Schema::table('labour_types', function (Blueprint $table) {
                $table->string('status', 20)->default('active');
            });
        }

        // VendorCategory repository/DTO/resource use code, description, status.
        Schema::table('vendor_categories', function (Blueprint $table) {
            if (! Schema::hasColumn('vendor_categories', 'code')) {
                $table->string('code', 50)->nullable()->unique()->after('id');
            }
            if (! Schema::hasColumn('vendor_categories', 'description')) {
                $table->text('description')->nullable()->after('name');
            }
            if (! Schema::hasColumn('vendor_categories', 'status')) {
                $table->boolean('status')->default(true)->after('description');
            }
        });
        DB::table('vendor_categories')->whereNull('code')->update(['code' => DB::raw("CONCAT('VCAT-', id)")]);

        // Resource exposes created_at/updated_at; model disables timestamps.
    }

    public function down(): void
    {
    }
};
