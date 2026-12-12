<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('snags', function (Blueprint $t) {
            $t->id();
            $t->foreignId('project_id')->constrained()->cascadeOnDelete();
            $t->unsignedInteger('seq');
            $t->string('title', 200);
            $t->text('description')->nullable();
            $t->string('location', 200)->nullable();          // block / floor / room
            $t->enum('category', ['civil', 'finishing', 'electrical', 'plumbing', 'mep', 'carpentry', 'painting', 'external', 'safety', 'other'])->default('other');
            $t->enum('priority', ['low', 'medium', 'high', 'critical'])->default('medium');
            $t->enum('status', ['open', 'in_progress', 'fixed', 'closed'])->default('open');
            $t->foreignId('raised_by')->nullable()->constrained('users')->nullOnDelete();
            $t->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $t->date('due_date')->nullable();
            $t->timestamp('fixed_at')->nullable();
            $t->timestamp('closed_at')->nullable();
            $t->foreignId('closed_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
            $t->softDeletes();
            $t->unique(['project_id', 'seq']);
            $t->index(['project_id', 'status']);
        });

        Schema::create('snag_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('snag_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('action', 40);   // raised, status, assigned, comment
            $t->string('from_status', 20)->nullable();
            $t->string('to_status', 20)->nullable();
            $t->text('note')->nullable();
            $t->timestamp('created_at')->useCurrent();
        });

        Schema::create('handover_checklists', function (Blueprint $t) {
            $t->id();
            $t->foreignId('project_id')->constrained()->cascadeOnDelete();
            $t->string('name', 200);
            $t->enum('status', ['in_progress', 'signed_off'])->default('in_progress');
            $t->string('signed_off_by_name', 150)->nullable();   // who accepted it on the client side
            $t->foreignId('signed_off_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('signed_off_at')->nullable();
            $t->text('remarks')->nullable();
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
            $t->softDeletes();
        });

        Schema::create('handover_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('checklist_id')->constrained('handover_checklists')->cascadeOnDelete();
            $t->string('section', 100);
            $t->string('title', 250);
            $t->unsignedSmallInteger('sequence')->default(0);
            $t->boolean('is_done')->default(false);
            $t->foreignId('done_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('done_at')->nullable();
            $t->string('remarks', 500)->nullable();
            $t->timestamps();
        });

        DB::statement("ALTER TABLE site_media MODIFY related_type ENUM('progress_update','dpr','task','snag') NOT NULL");
        Schema::table('site_media', function (Blueprint $t) {
            $t->string('phase', 20)->nullable();   // snag photos: 'raised' (before) or 'fixed' (after)
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('handover_items');
        Schema::dropIfExists('handover_checklists');
        Schema::dropIfExists('snag_events');
        Schema::dropIfExists('snags');
    }
};
