<?php

use App\Modules\Company\Equipment\Models\EquipmentRate;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Statuses used to follow "last added wins"; recompute them from the effective dates.
        DB::table('equipment_rates')->distinct()->pluck('equipment_id')->each(fn ($id) => EquipmentRate::refreshStatuses((int) $id));
    }

    public function down(): void
    {
    }
};
