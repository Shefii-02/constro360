<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('hr_departments', function (Blueprint $t) {
            $t->id();
            $t->string('name', 120);
            $t->string('code', 20)->unique();
            $t->unsignedBigInteger('head_employee_id')->nullable();
            $t->text('description')->nullable();
            $t->timestamps();
            $t->softDeletes();
        });

        Schema::create('hr_designations', function (Blueprint $t) {
            $t->id();
            $t->string('title', 120);
            $t->foreignId('department_id')->nullable()->constrained('hr_departments')->nullOnDelete();
            $t->unsignedTinyInteger('level')->default(1);
            $t->timestamps();
            $t->softDeletes();
        });

        Schema::create('hr_shifts', function (Blueprint $t) {
            $t->id();
            $t->string('name', 80);
            $t->time('start_time');
            $t->time('end_time');
            $t->unsignedSmallInteger('grace_minutes')->default(15);
            $t->unsignedSmallInteger('min_full_day_minutes')->default(420);
            $t->unsignedSmallInteger('min_half_day_minutes')->default(210);
            $t->timestamps();
        });

        Schema::create('employees', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->nullable()->unique()->constrained('users')->nullOnDelete();
            $t->string('employee_code', 20)->unique();
            $t->string('name', 150);
            $t->string('email', 150)->nullable();
            $t->string('phone', 30)->nullable();
            $t->enum('gender', ['male', 'female', 'other'])->nullable();
            $t->date('date_of_birth')->nullable();
            $t->string('blood_group', 5)->nullable();
            $t->date('join_date')->nullable();
            $t->date('probation_end_date')->nullable();
            $t->date('exit_date')->nullable();
            $t->foreignId('department_id')->nullable()->constrained('hr_departments')->nullOnDelete();
            $t->foreignId('designation_id')->nullable()->constrained('hr_designations')->nullOnDelete();
            $t->foreignId('manager_id')->nullable()->constrained('employees')->nullOnDelete();
            $t->foreignId('shift_id')->nullable()->constrained('hr_shifts')->nullOnDelete();
            $t->enum('employment_type', ['full_time', 'contract', 'intern', 'consultant'])->default('full_time');
            $t->enum('status', ['active', 'on_notice', 'resigned', 'terminated', 'inactive'])->default('active');
            $t->string('work_location', 150)->nullable();
            $t->boolean('is_field_staff')->default(false);
            $t->text('address')->nullable();
            $t->string('emergency_contact_name', 120)->nullable();
            $t->string('emergency_contact_phone', 30)->nullable();
            $t->string('pan', 12)->nullable();
            $t->string('uan', 20)->nullable();
            $t->string('bank_name', 100)->nullable();
            $t->string('bank_account_no', 30)->nullable();
            $t->string('bank_ifsc', 15)->nullable();
            $t->text('notes')->nullable();
            $t->timestamps();
            $t->softDeletes();
        });

        Schema::create('hr_salary_structures', function (Blueprint $t) {
            $t->id();
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->decimal('basic', 12, 2)->default(0);
            $t->decimal('hra', 12, 2)->default(0);
            $t->decimal('allowances', 12, 2)->default(0);
            $t->decimal('pf_percent', 5, 2)->default(12);
            $t->decimal('professional_tax', 10, 2)->default(0);
            $t->decimal('tds', 10, 2)->default(0);
            $t->decimal('overtime_rate_multiplier', 4, 2)->default(1.5);
            $t->date('effective_from');
            $t->timestamps();
            $t->index(['employee_id', 'effective_from']);
        });

        Schema::create('hr_leave_types', function (Blueprint $t) {
            $t->id();
            $t->string('name', 80);
            $t->string('code', 10)->unique();
            $t->decimal('annual_quota', 5, 1)->default(0);
            $t->boolean('is_paid')->default(true);
            $t->boolean('carry_forward')->default(false);
            $t->boolean('active')->default(true);
            $t->timestamps();
        });

        Schema::create('hr_leave_requests', function (Blueprint $t) {
            $t->id();
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->foreignId('leave_type_id')->constrained('hr_leave_types');
            $t->date('from_date');
            $t->date('to_date');
            $t->boolean('half_day')->default(false);
            $t->decimal('days', 5, 1);
            $t->text('reason')->nullable();
            $t->enum('status', ['pending', 'approved', 'rejected', 'cancelled'])->default('pending');
            $t->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('decided_at')->nullable();
            $t->text('decision_remarks')->nullable();
            $t->timestamps();
            $t->index(['employee_id', 'status']);
        });

        Schema::create('hr_holidays', function (Blueprint $t) {
            $t->id();
            $t->date('holiday_date')->unique();
            $t->string('name', 120);
            $t->boolean('optional')->default(false);
            $t->timestamps();
        });

        Schema::create('hr_attendance', function (Blueprint $t) {
            $t->id();
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->date('date');
            $t->timestamp('check_in_at')->nullable();
            $t->timestamp('check_out_at')->nullable();
            $t->decimal('check_in_lat', 10, 7)->nullable();
            $t->decimal('check_in_lng', 10, 7)->nullable();
            $t->decimal('check_out_lat', 10, 7)->nullable();
            $t->decimal('check_out_lng', 10, 7)->nullable();
            $t->unsignedInteger('check_in_distance_m')->nullable();
            $t->boolean('check_in_in_geofence')->nullable();
            $t->boolean('check_out_in_geofence')->nullable();
            $t->foreignId('project_id')->nullable()->constrained('projects')->nullOnDelete();
            $t->enum('status', ['present', 'half_day', 'absent', 'on_leave'])->default('present');
            $t->boolean('is_late')->default(false);
            $t->unsignedInteger('worked_minutes')->default(0);
            $t->unsignedInteger('overtime_minutes')->default(0);
            $t->enum('source', ['mobile', 'web', 'manual'])->default('mobile');
            $t->string('notes', 255)->nullable();
            $t->timestamps();
            $t->unique(['employee_id', 'date']);
            $t->index('date');
        });

        Schema::create('hr_staff_locations', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('employee_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignId('project_id')->nullable()->constrained('projects')->nullOnDelete();
            $t->decimal('lat', 10, 7);
            $t->decimal('lng', 10, 7);
            $t->float('accuracy_m')->nullable();
            $t->float('speed_kmh')->nullable();
            $t->unsignedTinyInteger('battery_pct')->nullable();
            $t->timestamp('recorded_at');
            $t->index(['user_id', 'recorded_at']);
            $t->index('recorded_at');
        });

        Schema::create('hr_payroll_runs', function (Blueprint $t) {
            $t->id();
            $t->char('month', 7)->unique();
            $t->enum('status', ['draft', 'finalized', 'paid'])->default('draft');
            $t->decimal('total_gross', 14, 2)->default(0);
            $t->decimal('total_deductions', 14, 2)->default(0);
            $t->decimal('total_net', 14, 2)->default(0);
            $t->foreignId('generated_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('finalized_at')->nullable();
            $t->timestamp('paid_at')->nullable();
            $t->timestamps();
        });

        Schema::create('hr_payslips', function (Blueprint $t) {
            $t->id();
            $t->foreignId('payroll_run_id')->constrained('hr_payroll_runs')->cascadeOnDelete();
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->decimal('days_in_month', 4, 1);
            $t->decimal('payable_days', 5, 1);
            $t->decimal('lop_days', 5, 1)->default(0);
            $t->decimal('overtime_hours', 6, 1)->default(0);
            $t->decimal('basic', 12, 2)->default(0);
            $t->decimal('hra', 12, 2)->default(0);
            $t->decimal('allowances', 12, 2)->default(0);
            $t->decimal('overtime_pay', 12, 2)->default(0);
            $t->decimal('gross', 12, 2)->default(0);
            $t->decimal('pf', 12, 2)->default(0);
            $t->decimal('professional_tax', 12, 2)->default(0);
            $t->decimal('tds', 12, 2)->default(0);
            $t->decimal('lop_deduction', 12, 2)->default(0);
            $t->decimal('total_deductions', 12, 2)->default(0);
            $t->decimal('net_pay', 12, 2)->default(0);
            $t->timestamps();
            $t->unique(['payroll_run_id', 'employee_id']);
        });

        Schema::create('hr_job_openings', function (Blueprint $t) {
            $t->id();
            $t->string('title', 150);
            $t->foreignId('department_id')->nullable()->constrained('hr_departments')->nullOnDelete();
            $t->string('location', 120)->nullable();
            $t->unsignedSmallInteger('positions')->default(1);
            $t->string('experience', 60)->nullable();
            $t->text('description')->nullable();
            $t->enum('status', ['open', 'on_hold', 'closed'])->default('open');
            $t->date('posted_on')->nullable();
            $t->timestamps();
            $t->softDeletes();
        });

        Schema::create('hr_candidates', function (Blueprint $t) {
            $t->id();
            $t->foreignId('job_opening_id')->constrained('hr_job_openings')->cascadeOnDelete();
            $t->string('name', 150);
            $t->string('email', 150)->nullable();
            $t->string('phone', 30)->nullable();
            $t->string('source', 80)->nullable();
            $t->decimal('experience_years', 4, 1)->nullable();
            $t->decimal('expected_ctc', 12, 2)->nullable();
            $t->enum('stage', ['applied', 'screening', 'interview', 'offer', 'hired', 'rejected'])->default('applied');
            $t->unsignedTinyInteger('rating')->nullable();
            $t->text('notes')->nullable();
            $t->timestamps();
            $t->softDeletes();
        });

        Schema::create('hr_performance_reviews', function (Blueprint $t) {
            $t->id();
            $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $t->foreignId('reviewer_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('period', 30);
            $t->decimal('rating', 3, 1)->nullable();
            $t->text('goals')->nullable();
            $t->text('strengths')->nullable();
            $t->text('improvements')->nullable();
            $t->enum('status', ['draft', 'submitted', 'acknowledged'])->default('draft');
            $t->timestamps();
        });

        Schema::table('projects', function (Blueprint $t) {
            $t->decimal('site_latitude', 10, 7)->nullable();
            $t->decimal('site_longitude', 10, 7)->nullable();
            $t->unsignedInteger('geofence_radius_m')->default(200);
        });

        // ---- seed: module + features, roles, defaults, employees for existing users
        $moduleId = DB::table('modules')->where('code', 'HR')->value('id') ?? DB::table('modules')->insertGetId([
            'code' => 'HR', 'name' => 'HR & Staff Tracking', 'description' => 'Employees, attendance, leave, payroll, recruitment, performance and GPS staff tracking',
            'category' => 'people', 'is_core' => 0, 'is_enabled' => 1, 'created_at' => now(), 'updated_at' => now(),
        ]);
        foreach (['EMPLOYEES' => 'Employee Directory', 'ATTENDANCE' => 'Attendance', 'LEAVE' => 'Leave Management', 'PAYROLL' => 'Payroll', 'RECRUITMENT' => 'Recruitment', 'PERFORMANCE' => 'Performance Reviews', 'STAFF_TRACKING' => 'GPS Staff Tracking'] as $i => $name) {
            DB::table('module_features')->updateOrInsert(['code' => $i], ['module_id' => $moduleId, 'name' => $name, 'is_core' => 0, 'is_enabled' => 1, 'display_order' => 0]);
        }

        foreach (['Project Manager', 'CEO', 'HR Manager', 'Field Staff'] as $role) {
            if (! DB::table('roles')->where('name', $role)->exists()) {
                DB::table('roles')->insert(['name' => $role, 'is_system_role' => 0, 'created_at' => now(), 'updated_at' => now()]);
            }
        }

        $shift = DB::table('hr_shifts')->insertGetId(['name' => 'General (9:30–18:30)', 'start_time' => '09:30:00', 'end_time' => '18:30:00', 'grace_minutes' => 15, 'created_at' => now(), 'updated_at' => now()]);
        $dept = [];
        foreach (['Management' => 'MGT', 'Projects & Site' => 'PRJ', 'Engineering' => 'ENG', 'Finance & Accounts' => 'FIN', 'Procurement' => 'PRC', 'Human Resources' => 'HR', 'Sales & CRM' => 'SAL'] as $n => $c) {
            $dept[$c] = DB::table('hr_departments')->insertGetId(['name' => $n, 'code' => $c, 'created_at' => now(), 'updated_at' => now()]);
        }
        foreach ([['Chief Executive Officer', 'MGT', 9], ['Project Manager', 'PRJ', 6], ['Site Engineer', 'PRJ', 3], ['Supervisor', 'PRJ', 2], ['Accountant', 'FIN', 3], ['Purchase Officer', 'PRC', 3], ['HR Executive', 'HR', 3], ['Sales Executive', 'SAL', 3]] as [$title, $d, $lvl]) {
            DB::table('hr_designations')->insert(['title' => $title, 'department_id' => $dept[$d], 'level' => $lvl, 'created_at' => now(), 'updated_at' => now()]);
        }
        foreach ([['Casual Leave', 'CL', 12, 1, 0], ['Sick Leave', 'SL', 8, 1, 0], ['Earned Leave', 'EL', 15, 1, 1], ['Loss of Pay', 'LOP', 0, 0, 0], ['Compensatory Off', 'CO', 0, 1, 0]] as [$n, $c, $q, $paid, $cf]) {
            DB::table('hr_leave_types')->insert(['name' => $n, 'code' => $c, 'annual_quota' => $q, 'is_paid' => $paid, 'carry_forward' => $cf, 'created_at' => now(), 'updated_at' => now()]);
        }
        foreach ([['2026-01-26', 'Republic Day'], ['2026-08-15', 'Independence Day'], ['2026-10-02', 'Gandhi Jayanti'], ['2026-11-08', 'Diwali'], ['2026-12-25', 'Christmas']] as [$d, $n]) {
            DB::table('hr_holidays')->insert(['holiday_date' => $d, 'name' => $n, 'created_at' => now(), 'updated_at' => now()]);
        }

        $n = 0;
        foreach (DB::table('users')->orderBy('id')->get() as $u) {
            DB::table('employees')->insert([
                'user_id' => $u->id, 'employee_code' => sprintf('EMP-%04d', ++$n), 'name' => $u->name, 'email' => $u->email, 'phone' => $u->phone ?? null,
                'join_date' => now()->toDateString(), 'shift_id' => $shift, 'is_field_staff' => str_contains(strtolower($u->name), 'engineer'),
                'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::table('projects', fn (Blueprint $t) => $t->dropColumn(['site_latitude', 'site_longitude', 'geofence_radius_m']));
        foreach (['hr_performance_reviews', 'hr_candidates', 'hr_job_openings', 'hr_payslips', 'hr_payroll_runs', 'hr_staff_locations', 'hr_attendance', 'hr_holidays', 'hr_leave_requests', 'hr_leave_types', 'hr_salary_structures', 'employees', 'hr_shifts', 'hr_designations', 'hr_departments'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
