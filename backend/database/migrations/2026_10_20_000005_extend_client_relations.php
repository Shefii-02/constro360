<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // The UI offers "blacklisted" but the enum only allowed active/inactive.
        DB::statement("ALTER TABLE clients MODIFY status ENUM('active','inactive','blacklisted') NOT NULL DEFAULT 'active'");
        // Contacts: SMS preferred method is allowed already; contact status unchanged.

        Schema::table('client_documents', function (Blueprint $table) {
            $table->string('name')->nullable()->after('doc_type');
            $table->string('file_name')->nullable();
            $table->string('mime_type', 120)->nullable();
            $table->unsignedBigInteger('file_size')->nullable();
            $table->text('description')->nullable();
            $table->softDeletes();
        });

        Schema::create('client_addresses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained()->cascadeOnDelete();
            $table->enum('type', ['billing', 'shipping', 'registered', 'site', 'other'])->default('other');
            $table->string('label', 100)->nullable();
            $table->string('line1');
            $table->string('line2')->nullable();
            $table->string('city', 100)->nullable();
            $table->string('state', 100)->nullable();
            $table->string('pincode', 12)->nullable();
            $table->string('country', 100)->default('India');
            $table->string('gstin', 15)->nullable();
            $table->boolean('is_primary')->default(false);
            $table->timestamps();
            $table->softDeletes();
        });

        // Communication channels beyond the original four.
        DB::statement("ALTER TABLE communication_logs MODIFY channel ENUM('call','email','whatsapp','sms','meeting','site_visit','other') NOT NULL");
    }

    public function down(): void
    {
        Schema::dropIfExists('client_addresses');
        Schema::table('client_documents', function (Blueprint $table) {
            $table->dropSoftDeletes();
            $table->dropColumn(['name', 'file_name', 'mime_type', 'file_size', 'description']);
        });
    }
};
