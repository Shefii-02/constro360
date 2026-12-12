<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('boqs', function (Blueprint $t) {
            $t->string('title', 200)->nullable()->after('boq_code');
            $t->text('description')->nullable()->after('title');
        });

        DB::statement("ALTER TABLE boq_items MODIFY category ENUM('material','labour','equipment','subcontract','other') NOT NULL");
        Schema::table('boq_items', function (Blueprint $t) {
            $t->foreignId('boq_item_master_id')->nullable()->after('boq_id')->constrained('boq_item_masters')->nullOnDelete();
            $t->text('notes')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('boq_items', function (Blueprint $t) {
            $t->dropConstrainedForeignId('boq_item_master_id');
            $t->dropColumn('notes');
        });
        Schema::table('boqs', function (Blueprint $t) {
            $t->dropColumn(['title', 'description']);
        });
    }
};
