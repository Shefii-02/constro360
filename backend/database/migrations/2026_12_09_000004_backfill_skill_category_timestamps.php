<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // The model had timestamps disabled, so rows were saved with NULL dates.
        DB::table('skill_categories')->whereNull('created_at')->update(['created_at' => now()]);
        DB::table('skill_categories')->whereNull('updated_at')->update(['updated_at' => now()]);
    }

    public function down(): void
    {
    }
};
