<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Real `contracts` table — closes the last remaining stub. Nothing else
 * in this project ever created a plain-column placeholder for `contracts`
 * the way `vendors` and `proposals` were stubbed; `vendor_agreements.
 * contract_id` was simply left as an unconstrained nullable column since
 * Module 9. That FK is retrofitted in the next migration now that this
 * table exists.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contracts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->nullable()->constrained('projects')->nullOnDelete();
            $table->enum('party_type', ['client', 'vendor', 'contractor']);
            $table->unsignedBigInteger('party_id'); // polymorphic — see party_type
            $table->string('contract_number', 30)->unique();
            $table->date('start_date')->nullable();
            $table->date('end_date')->nullable();
            $table->string('file_url', 500)->nullable();
             $table->timestamps();
             $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contracts');
    }
};
