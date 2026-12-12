<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('daily_progress_reports', function (Blueprint $t) {
            $t->decimal('temperature_c', 4, 1)->nullable()->after('weather');
            $t->text('next_day_plan')->nullable()->after('issues_summary');
            $t->timestamp('submitted_at')->nullable();
        });
        DB::table('daily_progress_reports')->whereNull('created_at')->update(['created_at' => now(), 'updated_at' => now()]);

        Schema::create('dpr_materials', function (Blueprint $t) {
            $t->id();
            $t->foreignId('dpr_id')->constrained('daily_progress_reports')->cascadeOnDelete();
            $t->foreignId('material_id')->nullable()->constrained('material_master')->nullOnDelete();
            $t->string('name', 150);
            $t->decimal('quantity', 14, 3);
            $t->string('unit', 30)->nullable();
            $t->timestamps();
        });

        Schema::create('dpr_hindrances', function (Blueprint $t) {
            $t->id();
            $t->foreignId('dpr_id')->constrained('daily_progress_reports')->cascadeOnDelete();
            $t->enum('type', ['weather', 'material_shortage', 'labour_shortage', 'equipment', 'design_change', 'client', 'permit', 'other']);
            $t->text('description');
            $t->decimal('hours_lost', 4, 1)->default(0);
            $t->timestamps();
        });

        // Photos are now real uploads on the private disk, with where/when they were taken.
        DB::statement('ALTER TABLE site_media MODIFY file_url VARCHAR(500) NULL');
        Schema::table('site_media', function (Blueprint $t) {
            $t->string('file_path', 500)->nullable()->after('file_url');
            $t->string('mime', 100)->nullable();
            $t->unsignedInteger('size_bytes')->nullable();
            $t->decimal('latitude', 10, 7)->nullable();
            $t->decimal('longitude', 10, 7)->nullable();
            $t->decimal('accuracy_m', 8, 1)->nullable();
            $t->timestamp('captured_at')->nullable();
            $t->string('caption', 255)->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dpr_hindrances');
        Schema::dropIfExists('dpr_materials');
    }
};
