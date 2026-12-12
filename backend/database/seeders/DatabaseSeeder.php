<?php

declare(strict_types=1);

namespace Database\Seeders;

use Illuminate\Database\Seeder;

final class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Order matters: permissions must exist before RoleUserSeeder
        // assigns them to roles.
        $this->call([
            ModuleFeatureSeeder::class,
            RoleUserSeeder::class,
        ]);
    }
}
