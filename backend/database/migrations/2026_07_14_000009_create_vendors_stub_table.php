<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * MINIMAL STUB — Estimation's Vendor Rate Comparison needs a `vendors` table
 * to exist and needs foreign keys against it. Full Vendor Management
 * (Module 9: categories, documents, scorecards, RFQs, portal users) will
 * extend this table with ALTER statements when that module is built —
 * intentionally not duplicating the full vendors schema here.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vendors', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->string('gstin', 15)->nullable();
            $table->enum('status', ['active', 'inactive', 'blacklisted'])->default('active');
            $table->timestamp('onboarded_at')->useCurrent();
             $table->timestamps();
             $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vendors');
    }
};
