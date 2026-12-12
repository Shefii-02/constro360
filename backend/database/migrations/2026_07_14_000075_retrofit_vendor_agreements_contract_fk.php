<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * `contracts` now exists — same retrofit pattern as
 * 2026_07_14_000018_retrofit_project_foreign_keys.php: constrain the FK
 * that was left plain back in Module 9 because its target table didn't
 * exist yet.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vendor_agreements', function (Blueprint $table) {
            $table->foreign('contract_id')->references('id')->on('contracts')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('vendor_agreements', fn (Blueprint $table) => $table->dropForeign(['contract_id']));
    }
};
