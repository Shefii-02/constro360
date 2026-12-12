<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('boq_item_masters', function (Blueprint $t) {
            $t->decimal('default_rate', 14, 2)->nullable()->after('unit');
        });
    }

    public function down(): void
    {
        Schema::table('boq_item_masters', function (Blueprint $t) {
            $t->dropColumn('default_rate');
        });
    }
};
