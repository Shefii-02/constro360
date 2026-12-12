<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Two demo accounts, deliberately different in scope, so testing can
 * actually exercise the gating logic instead of just proving "logged in
 * users can do things":
 *
 *   admin@demo.test    / password  — Super Admin, every permission, use
 *                                     this to walk the full business chain
 *   engineer@demo.test / password  — Site Engineer, a deliberately narrow
 *                                     set (Labour + Mobile + view-only
 *                                     Project Execution), use this to
 *                                     confirm a 403 actually happens on
 *                                     endpoints outside that scope —
 *                                     e.g. try creating a Purchase Order
 *                                     with this account and expect
 *                                     feature_not_enabled.
 */
final class RoleUserSeeder extends Seeder
{
    public function run(): void
    {
        $superAdmin = Role::query()->updateOrCreate(['name' => 'Super Admin'], ['is_system_role' => true]);
        $siteEngineer = Role::query()->updateOrCreate(['name' => 'Site Engineer'], ['is_system_role' => false]);

        // Super Admin gets every permission that exists.
        $allPermissionIds = Permission::query()->pluck('id');
        $superAdmin->permissions()->sync($allPermissionIds);

        // Site Engineer: a realistic narrow slice — attendance, output,
        // DPR submission, and read-only project visibility. Deliberately
        // excludes anything financial, procurement, or approval-related.
        $siteEngineerPermissionCodes = [
            'LABOUR.LABOUR_REGISTRATION.view',
            'LABOUR.ATTENDANCE_TRACKING.create',
            'LABOUR.PRODUCTIVITY_TRACKING.create',
            'MOBILE.SITE_ENGINEER_APP.create',
            'MOBILE.OFFLINE_SYNC.create',
            'MOBILE.OFFLINE_SYNC.view',
            'PROJECT_EXECUTION.PROJECT_SETUP.view',
            'PROJECT_EXECUTION.TASK_COLLABORATION.view',
            'PROJECT_EXECUTION.TASK_COLLABORATION.create',
            'QUALITY.INSPECTION_MANAGEMENT.view',
            'QUALITY.INSPECTION_MANAGEMENT.create',
        ];
        $siteEngineerPermissionIds = Permission::query()->whereIn('code', $siteEngineerPermissionCodes)->pluck('id');
        $siteEngineer->permissions()->sync($siteEngineerPermissionIds);

        $admin = User::query()->updateOrCreate(
            ['email' => 'admin@demo.test'],
            [
                'name' => 'Demo Admin',
                'password' => Hash::make('password'),
                'status' => 'active',
            ]
        );
        $admin->roles()->syncWithoutDetaching([$superAdmin->id]);

        $engineer = User::query()->updateOrCreate(
            ['email' => 'engineer@demo.test'],
            [
                'name' => 'Demo Site Engineer',
                'password' => Hash::make('password'),
                'status' => 'active',
            ]
        );
        $engineer->roles()->syncWithoutDetaching([$siteEngineer->id]);

        // One demo user per approver role, so approval workflows can be
        // exercised level by level (all with password "password").
        foreach ([
            'pm@demo.test' => ['Demo Project Manager', 'Project Manager'],
            'finance@demo.test' => ['Demo Finance Manager', 'Finance Manager'],
            'procurement@demo.test' => ['Demo Procurement Manager', 'Procurement Manager'],
            'warehouse@demo.test' => ['Demo Warehouse Manager', 'Warehouse Manager'],
            'ceo@demo.test' => ['Demo CEO', 'CEO'],
        ] as $email => [$name, $roleName]) {
            $role = Role::query()->firstOrCreate(['name' => $roleName], ['is_system_role' => false]);
            $user = User::query()->updateOrCreate(
                ['email' => $email],
                ['name' => $name, 'password' => Hash::make('password'), 'status' => 'active']
            );
            $user->roles()->syncWithoutDetaching([$role->id]);
        }
    }
}
