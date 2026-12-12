<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Reusable checklist templates (e.g. "Scaffolding daily check").
        Schema::create('safety_checklists', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->enum('category', ['general', 'scaffolding', 'excavation', 'electrical', 'working_at_height', 'fire', 'ppe', 'housekeeping', 'machinery'])->default('general');
            $table->json('items'); // ["Guard rails installed", ...]
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('safety_audits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->foreignId('safety_checklist_id')->nullable()->constrained('safety_checklists')->nullOnDelete();
            $table->enum('type', ['daily_checklist', 'weekly_audit', 'monthly_audit', 'external_audit'])->default('daily_checklist');
            $table->date('audit_date');
            $table->foreignId('auditor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->json('results')->nullable(); // [{item, result: pass|fail|na, remarks}]
            $table->decimal('score', 5, 2)->nullable(); // % of applicable items passed
            $table->enum('status', ['scheduled', 'completed'])->default('scheduled');
            $table->text('remarks')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('ppe_checks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->date('check_date');
            $table->unsignedInteger('workers_checked');
            $table->unsignedInteger('workers_compliant');
            $table->json('missing_items')->nullable(); // {"helmet": 2, "harness": 1}
            $table->foreignId('checked_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('remarks')->nullable();
            $table->timestamps();
        });

        Schema::create('safety_incidents', function (Blueprint $table) {
            $table->id();
            $table->string('incident_no', 30)->unique();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->enum('type', ['accident', 'near_miss', 'unsafe_act', 'unsafe_condition', 'property_damage', 'environmental']);
            $table->enum('severity', ['low', 'medium', 'high', 'critical'])->default('low');
            $table->dateTime('occurred_at');
            $table->string('location', 200)->nullable();
            $table->text('description');
            $table->unsignedInteger('injured_count')->default(0);
            $table->boolean('lost_time')->default(false); // lost-time injury (LTI)
            $table->foreignId('reported_by')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('status', ['reported', 'investigating', 'action_pending', 'closed'])->default('reported');
            $table->foreignId('investigator_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('root_cause')->nullable();
            $table->text('corrective_action')->nullable();
            $table->date('action_due_date')->nullable();
            $table->dateTime('closed_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('safety_trainings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title', 200);
            $table->enum('type', ['induction', 'toolbox_talk', 'first_aid', 'fire_safety', 'working_at_height', 'equipment', 'other'])->default('toolbox_talk');
            $table->date('training_date');
            $table->string('trainer', 150)->nullable();
            $table->decimal('duration_hours', 5, 2)->default(1);
            $table->json('attendees')->nullable(); // [{labourer_id?, name}]
            $table->text('topics')->nullable();
            $table->timestamps();
        });

        Schema::create('safety_certifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('labourer_id')->nullable()->constrained('labourers')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('holder_name', 150);
            $table->string('certificate_name', 200);
            $table->string('issuer', 150)->nullable();
            $table->string('certificate_no', 100)->nullable();
            $table->date('issue_date')->nullable();
            $table->date('expiry_date')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('safety_certifications');
        Schema::dropIfExists('safety_trainings');
        Schema::dropIfExists('safety_incidents');
        Schema::dropIfExists('ppe_checks');
        Schema::dropIfExists('safety_audits');
        Schema::dropIfExists('safety_checklists');
    }
};
