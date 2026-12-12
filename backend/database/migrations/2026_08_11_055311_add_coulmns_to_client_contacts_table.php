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
        Schema::table('client_contacts', function (Blueprint $table) {
            $table->string('department')
                ->nullable()
                ->after('designation');

            $table->string('alternate_phone', 30)
                ->nullable()
                ->after('phone');

            $table->string('whatsapp_number', 30)
                ->nullable()
                ->after('alternate_phone');

            $table->enum('preferred_contact_method', [
                'phone',
                'email',
                'whatsapp',
                'sms',
            ])
                ->nullable()
                ->after('whatsapp_number');

            $table->text('notes')
                ->nullable()
                ->after('preferred_contact_method');

            $table->enum('status', [
                'active',
                'inactive',
            ])
                ->default('active')
                ->after('is_primary');

        });
    }

    public function down(): void
    {
        Schema::table('client_contacts', function (Blueprint $table) {
            $table->dropColumn([
                'department',
                'alternate_phone',
                'whatsapp_number',
                'preferred_contact_method',
                'notes',
                'status',
            ]);
        });
    }
};
