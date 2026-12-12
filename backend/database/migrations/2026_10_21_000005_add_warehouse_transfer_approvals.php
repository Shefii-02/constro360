<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Default approval workflows for inter-warehouse stock transfers, valued at
 * the source warehouse's average cost. Editable from the Approvals screen.
 */
return new class extends Migration {
    public function up(): void
    {
        if (! DB::table('roles')->where('name', 'Warehouse Manager')->exists()) {
            DB::table('roles')->insert(['name' => 'Warehouse Manager', 'is_system_role' => 0, 'created_at' => now(), 'updated_at' => now()]);
        }
        $role = fn (string $n) => DB::table('roles')->where('name', $n)->value('id');

        $defaults = [
            ['Stock transfer up to ₹5,00,000', null, 500000, 10, [['Warehouse', 'Warehouse Manager', 24, 'CEO']]],
            ['Stock transfer above ₹5,00,000', 500000.01, null, 20, [['Warehouse', 'Warehouse Manager', 24, 'CEO'], ['Operations', 'CEO', 48, 'Super Admin']]],
        ];
        foreach ($defaults as [$name, $min, $max, $prio, $levels]) {
            if (DB::table('approval_workflows')->where('reference_type', 'warehouse_transfer')->where('name', $name)->exists()) {
                continue;
            }
            $wid = DB::table('approval_workflows')->insertGetId([
                'module_name' => 'warehouse_transfer', 'reference_type' => 'warehouse_transfer', 'name' => $name,
                'levels_count' => count($levels), 'min_amount' => $min, 'max_amount' => $max, 'priority' => $prio,
                'is_active' => 1, 'created_at' => now(), 'updated_at' => now(),
            ]);
            foreach ($levels as $i => [$levelName, $approverRole, $sla, $escalateTo]) {
                DB::table('approval_levels')->insert([
                    'workflow_id' => $wid, 'sequence' => $i + 1, 'name' => $levelName, 'approver_type' => 'role',
                    'approver_role_id' => $role($approverRole), 'escalation_hours' => $sla, 'escalate_to_role_id' => $role($escalateTo),
                    'reminder_hours' => 12, 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        $ids = DB::table('approval_workflows')->where('reference_type', 'warehouse_transfer')->pluck('id');
        DB::table('approval_levels')->whereIn('workflow_id', $ids)->delete();
        DB::table('approval_workflows')->whereIn('id', $ids)->delete();
    }
};
