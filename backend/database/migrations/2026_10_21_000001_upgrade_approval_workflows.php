<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // enums -> strings so new reference types / actions need no further migrations
        DB::statement('ALTER TABLE approval_requests MODIFY reference_type VARCHAR(30) NOT NULL');
        DB::statement("ALTER TABLE approval_requests MODIFY status VARCHAR(20) NOT NULL DEFAULT 'pending'");
        DB::statement('ALTER TABLE approval_actions MODIFY action VARCHAR(20) NOT NULL');
        DB::statement('ALTER TABLE approval_actions MODIFY level_id BIGINT UNSIGNED NULL');
        DB::statement('ALTER TABLE approval_levels MODIFY approver_role_id BIGINT UNSIGNED NULL');

        Schema::table('approval_workflows', function (Blueprint $t) {
            $t->text('description')->nullable();
            $t->string('reference_type', 30)->nullable()->index();
            $t->decimal('min_amount', 16, 2)->nullable();
            $t->decimal('max_amount', 16, 2)->nullable();
            $t->foreignId('project_id')->nullable()->constrained('projects')->nullOnDelete();
            $t->foreignId('department_id')->nullable()->constrained('hr_departments')->nullOnDelete();
            $t->integer('priority')->default(0);
            $t->boolean('is_active')->default(true);
        });

        Schema::table('approval_levels', function (Blueprint $t) {
            $t->string('name', 120)->nullable();
            $t->string('approver_type', 10)->default('role');           // role | user | manager
            $t->foreignId('approver_user_id')->nullable()->constrained('users')->nullOnDelete();
            $t->foreignId('escalate_to_role_id')->nullable()->constrained('roles')->nullOnDelete();
            $t->unsignedSmallInteger('reminder_hours')->default(12);
        });

        Schema::table('approval_requests', function (Blueprint $t) {
            $t->string('title', 200)->nullable();
            $t->decimal('amount', 16, 2)->nullable();
            $t->foreignId('project_id')->nullable()->constrained('projects')->nullOnDelete();
            $t->text('reason')->nullable();
            $t->timestamp('due_at')->nullable();
            $t->timestamp('last_reminder_at')->nullable();
            $t->unsignedTinyInteger('escalation_count')->default(0);
            $t->foreignId('escalated_role_id')->nullable()->constrained('roles')->nullOnDelete();
            $t->timestamp('completed_at')->nullable();
            $t->index(['status', 'due_at']);
        });

        Schema::create('approval_delegations', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained('users')->cascadeOnDelete();           // who is away
            $t->foreignId('delegate_user_id')->constrained('users')->cascadeOnDelete();  // who acts for them
            $t->date('from_date');
            $t->date('to_date');
            $t->string('reason', 255)->nullable();
            $t->boolean('active')->default(true);
            $t->timestamps();
        });

        Schema::create('approval_tokens', function (Blueprint $t) {
            $t->id();
            $t->foreignId('approval_request_id')->constrained('approval_requests')->cascadeOnDelete();
            $t->foreignId('level_id')->constrained('approval_levels')->cascadeOnDelete();
            $t->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $t->char('token_hash', 64)->unique();
            $t->timestamp('expires_at');
            $t->timestamp('used_at')->nullable();
            $t->timestamps();
        });

        // ---- roles used by default workflows
        foreach (['Finance Manager', 'Procurement Manager', 'Department Head'] as $r) {
            if (! DB::table('roles')->where('name', $r)->exists()) {
                DB::table('roles')->insert(['name' => $r, 'is_system_role' => 0, 'created_at' => now(), 'updated_at' => now()]);
            }
        }
        $role = fn (string $n) => DB::table('roles')->where('name', $n)->value('id');

        // ---- sensible, editable defaults: [reference_type, name, min, max, priority, levels[[name, type, role, sla_hours, escalate_to]]]
        $defaults = [
            ['material_request', 'Material request — site approval', null, null, 0, [['Project Manager', 'role', 'Project Manager', 24, 'CEO']]],
            ['expense', 'Expense up to ₹50,000', null, 50000, 10, [['Project Manager', 'role', 'Project Manager', 24, 'CEO']]],
            ['expense', 'Expense above ₹50,000', 50000.01, null, 20, [['Project Manager', 'role', 'Project Manager', 24, 'CEO'], ['Finance', 'role', 'Finance Manager', 48, 'CEO']]],
            ['pr', 'Purchase requisition', null, null, 0, [['Project Manager', 'role', 'Project Manager', 24, 'CEO'], ['Procurement', 'role', 'Procurement Manager', 24, 'CEO']]],
            ['po', 'Purchase order up to ₹1,00,000', null, 100000, 10, [['Procurement', 'role', 'Procurement Manager', 24, 'CEO']]],
            ['po', 'Purchase order ₹1,00,000 – ₹10,00,000', 100000.01, 1000000, 20, [['Procurement', 'role', 'Procurement Manager', 24, 'CEO'], ['Finance', 'role', 'Finance Manager', 48, 'CEO']]],
            ['po', 'Purchase order above ₹10,00,000', 1000000.01, null, 30, [['Procurement', 'role', 'Procurement Manager', 24, 'CEO'], ['Finance', 'role', 'Finance Manager', 48, 'CEO'], ['Management', 'role', 'CEO', 72, 'Super Admin']]],
            ['running_bill', 'Contractor running bill', null, null, 0, [['Project Manager', 'role', 'Project Manager', 48, 'CEO'], ['Finance', 'role', 'Finance Manager', 48, 'CEO']]],
            ['proposal', 'Client proposal', null, null, 0, [['Management', 'role', 'CEO', 72, 'Super Admin']]],
        ];
        foreach ($defaults as [$type, $name, $min, $max, $prio, $levels]) {
            $wid = DB::table('approval_workflows')->insertGetId([
                'module_name' => $type, 'reference_type' => $type, 'name' => $name, 'levels_count' => count($levels), 'min_amount' => $min, 'max_amount' => $max,
                'priority' => $prio, 'is_active' => 1, 'created_at' => now(), 'updated_at' => now(),
            ]);
            foreach ($levels as $i => [$ln, $lt, $lr, $sla, $esc]) {
                DB::table('approval_levels')->insert([
                    'workflow_id' => $wid, 'sequence' => $i + 1, 'name' => $ln, 'approver_type' => $lt, 'approver_role_id' => $role($lr), 'escalation_hours' => $sla,
                    'escalate_to_role_id' => $role($esc), 'reminder_hours' => 12, 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('approval_tokens');
        Schema::dropIfExists('approval_delegations');
    }
};
