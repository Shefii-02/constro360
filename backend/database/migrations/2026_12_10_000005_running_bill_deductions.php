<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('work_orders', function (Blueprint $t) {
            $t->decimal('retention_percent', 5, 2)->default(5)->after('value');   // held back until defects period ends
            $t->decimal('tds_percent', 5, 2)->default(1)->after('retention_percent'); // TDS u/s 194C
        });
        Schema::table('running_bills', function (Blueprint $t) {
            $t->decimal('retention_percent', 5, 2)->nullable()->after('amount_approved');
            $t->decimal('retention_amount', 16, 2)->nullable()->after('retention_percent');
            $t->decimal('tds_percent', 5, 2)->nullable()->after('retention_amount');
            $t->decimal('tds_amount', 16, 2)->nullable()->after('tds_percent');
            $t->decimal('other_deductions', 16, 2)->nullable()->after('tds_amount');
            $t->decimal('net_payable', 16, 2)->nullable()->after('other_deductions');
        });
    }

    public function down(): void
    {
        Schema::table('running_bills', function (Blueprint $t) {
            $t->dropColumn(['retention_percent', 'retention_amount', 'tds_percent', 'tds_amount', 'other_deductions', 'net_payable']);
        });
        Schema::table('work_orders', function (Blueprint $t) {
            $t->dropColumn(['retention_percent', 'tds_percent']);
        });
    }
};
