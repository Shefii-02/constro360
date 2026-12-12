<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('dms_folders', function (Blueprint $t) {
            $t->id();
            $t->foreignId('parent_id')->nullable()->constrained('dms_folders')->cascadeOnDelete();
            $t->foreignId('project_id')->nullable()->constrained('projects')->cascadeOnDelete();
            $t->string('name', 120);
            $t->string('kind', 20)->default('general');       // general | drawings | contracts | boq | specs | quality | safety …
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['project_id', 'parent_id']);
        });

        DB::statement("ALTER TABLE documents MODIFY category VARCHAR(30) NOT NULL DEFAULT 'other'");
        Schema::table('documents', function (Blueprint $t) {
            $t->foreignId('folder_id')->nullable()->constrained('dms_folders')->nullOnDelete();
            $t->text('description')->nullable();
            $t->string('doc_number', 60)->nullable()->index();   // drawing / document number
            $t->string('revision', 20)->nullable();
            $t->string('discipline', 30)->nullable();
            $t->string('status', 20)->default('draft');           // draft | in_review | approved | rejected | superseded | archived
            $t->json('tags')->nullable();
            $t->string('file_name')->nullable();
            $t->string('mime_type', 150)->nullable();
            $t->unsignedBigInteger('file_size')->nullable();
            $t->char('checksum', 64)->nullable();
            $t->date('expires_on')->nullable();
            $t->boolean('is_confidential')->default(false);
            $t->unsignedInteger('download_count')->default(0);
        });

        Schema::table('document_versions', function (Blueprint $t) {
            $t->string('revision', 20)->nullable();
            $t->string('file_name')->nullable();
            $t->string('mime_type', 150)->nullable();
            $t->unsignedBigInteger('file_size')->nullable();
            $t->char('checksum', 64)->nullable();
            $t->text('notes')->nullable();
        });

        DB::statement("ALTER TABLE document_approvals MODIFY status VARCHAR(20) NOT NULL DEFAULT 'pending'");
        Schema::table('document_approvals', function (Blueprint $t) {
            $t->date('due_date')->nullable();
            $t->text('message')->nullable();
            $t->text('remarks')->nullable();
            $t->foreignId('requested_by')->nullable()->constrained('users')->nullOnDelete();
            $t->string('signature_type', 10)->nullable();         // drawn | typed
            $t->string('signed_name', 150)->nullable();
            $t->string('signed_ip', 45)->nullable();
            $t->char('signed_checksum', 64)->nullable();          // hash of the file version that was signed
            $t->unsignedInteger('signed_version')->nullable();
        });

        Schema::create('dms_activity', function (Blueprint $t) {
            $t->id();
            $t->foreignId('document_id')->nullable()->constrained('documents')->cascadeOnDelete();
            $t->unsignedBigInteger('contract_id')->nullable();
            $t->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('action', 30);
            $t->string('details', 500)->nullable();
            $t->string('ip', 45)->nullable();
            $t->timestamps();
            $t->index(['document_id', 'created_at']);
        });

        DB::statement("ALTER TABLE contracts MODIFY party_type VARCHAR(20) NOT NULL");
        Schema::table('contracts', function (Blueprint $t) {
            $t->string('title', 200)->nullable();
            $t->string('contract_type', 20)->default('client');   // client | vendor | contractor | subcontract | nda | employment | other
            $t->string('status', 20)->default('draft');           // draft | active | expired | terminated | completed
            $t->string('party_name', 200)->nullable();            // free-text party when not a client/vendor/contractor row
            $t->decimal('value', 16, 2)->nullable();
            $t->date('signed_on')->nullable();
            $t->date('renewal_date')->nullable();
            $t->unsignedSmallInteger('notice_days')->default(30);
            $t->text('terms')->nullable();
            $t->foreignId('document_id')->nullable()->constrained('documents')->nullOnDelete();
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
        });
        DB::statement('ALTER TABLE contracts MODIFY party_id BIGINT UNSIGNED NULL');
        DB::statement('ALTER TABLE contracts MODIFY start_date DATE NULL');
        DB::statement('ALTER TABLE contracts MODIFY file_url VARCHAR(500) NULL');

        // default company-level folders (project folders are created on demand)
        foreach (['Drawings' => 'drawings', 'Contracts & Agreements' => 'contracts', 'BOQ & Estimates' => 'boq', 'Specifications' => 'specs', 'Correspondence' => 'general', 'Quality & Safety' => 'quality', 'Reports' => 'general'] as $n => $k) {
            DB::table('dms_folders')->insert(['name' => $n, 'kind' => $k, 'project_id' => null, 'parent_id' => null, 'created_at' => now(), 'updated_at' => now()]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('dms_activity');
        Schema::dropIfExists('dms_folders');
    }
};
