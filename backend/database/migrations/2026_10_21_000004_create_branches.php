<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    private const ATTACH = ['projects', 'employees', 'leads', 'warehouses', 'equipment_assets'];

    public function up(): void
    {
        Schema::create('branches', function (Blueprint $t) {
            $t->id();
            $t->string('code', 20)->unique();
            $t->string('name', 150);
            $t->string('type', 20)->default('branch');            // head_office | regional | branch | site_office
            $t->foreignId('parent_id')->nullable()->constrained('branches')->nullOnDelete();
            $t->string('region', 80)->nullable();
            $t->string('address')->nullable();
            $t->string('city', 100)->nullable();
            $t->string('state', 100)->nullable();
            $t->string('gstin', 15)->nullable();
            $t->string('phone', 30)->nullable();
            $t->string('email', 150)->nullable();
            $t->foreignId('head_user_id')->nullable()->constrained('users')->nullOnDelete();
            $t->boolean('is_head_office')->default(false);
            $t->string('status', 10)->default('active');           // active | inactive
            $t->decimal('annual_revenue_target', 16, 2)->nullable();
            $t->decimal('annual_profit_target', 16, 2)->nullable();
            $t->timestamps();
            $t->softDeletes();
        });

        Schema::create('user_branches', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $t->foreignId('branch_id')->constrained('branches')->cascadeOnDelete();
            $t->boolean('is_default')->default(false);
            $t->timestamps();
            $t->unique(['user_id', 'branch_id']);
        });

        foreach (self::ATTACH as $table) {
            if (Schema::hasTable($table) && ! Schema::hasColumn($table, 'branch_id')) {
                Schema::table($table, fn (Blueprint $t) => $t->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete());
            }
        }

        // Head office exists from day one and owns everything that already exists, so nothing disappears from reports.
        $ho = DB::table('branches')->insertGetId(['code' => 'HO', 'name' => 'Head Office', 'type' => 'head_office', 'is_head_office' => 1, 'status' => 'active', 'created_at' => now(), 'updated_at' => now()]);
        foreach (self::ATTACH as $table) {
            if (Schema::hasTable($table)) { DB::table($table)->update(['branch_id' => $ho]); }
        }
        foreach (DB::table('users')->pluck('id') as $uid) {
            DB::table('user_branches')->insert(['user_id' => $uid, 'branch_id' => $ho, 'is_default' => 1, 'created_at' => now(), 'updated_at' => now()]);
        }

        $moduleId = DB::table('modules')->where('code', 'BRANCH')->value('id') ?? DB::table('modules')->insertGetId([
            'code' => 'BRANCH', 'name' => 'Multi-Branch', 'description' => 'Branches, branch users, consolidation and branch comparison', 'category' => 'organization', 'is_core' => 0, 'is_enabled' => 1, 'created_at' => now(), 'updated_at' => now(),
        ]);
        foreach (['BRANCH_MANAGEMENT' => 'Branch Management', 'CONSOLIDATION' => 'Financial Consolidation', 'BRANCH_ANALYTICS' => 'Branch Performance Analytics'] as $code => $name) {
            DB::table('module_features')->updateOrInsert(['code' => $code], ['module_id' => $moduleId, 'name' => $name, 'is_core' => 0, 'is_enabled' => 1, 'display_order' => 0]);
        }
    }

    public function down(): void
    {
        foreach (self::ATTACH as $table) {
            if (Schema::hasTable($table) && Schema::hasColumn($table, 'branch_id')) {
                Schema::table($table, function (Blueprint $t) use ($table) { $t->dropConstrainedForeignId('branch_id'); });
            }
        }
        Schema::dropIfExists('user_branches');
        Schema::dropIfExists('branches');
    }
};
