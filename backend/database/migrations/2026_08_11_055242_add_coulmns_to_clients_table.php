<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('clients', function (Blueprint $table) {
            $table->string('client_code', 50)
                ->unique()
                ->after('id');

            $table->enum('client_type', ['individual', 'company'])
                ->default('individual')
                ->after('client_code');

            $table->string('company_name')->nullable()->after('name');

            $table->string('email')->nullable()->after('company_name');

            $table->string('phone', 30)->nullable()->after('email');

            $table->string('website')->nullable()->after('phone');

            $table->string('tax_type', 30)->nullable()->after('gstin');

            $table->string('tax_number', 100)->nullable()->after('tax_type');

            $table->string('industry')->nullable()->after('tax_number');

            $table->string('source')->nullable()->after('industry');

            $table->text('notes')->nullable()->after('source');

            $table->foreignId('created_by')
                ->nullable()
                ->after('notes')
                ->constrained('users')
                ->nullOnDelete();


        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('clients', function (Blueprint $table) {
            $table->dropForeign(['created_by']);

            $table->dropColumn([
                'client_code',
                'client_type',
                'company_name',
                'email',
                'phone',
                'website',
                'tax_type',
                'tax_number',
                'industry',
                'source',
                'notes',
                'created_by',
            ]);
        });
    }
};
