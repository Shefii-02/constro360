<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('checklists', function (Blueprint $t) {
            $t->text('description')->nullable();
            $t->string('type', 20)->default('work');          // material | work | site_audit
            $t->boolean('is_active')->default(true);
            $t->unsignedSmallInteger('version')->default(1);
        });

        Schema::create('checklist_template_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('checklist_id')->constrained('checklists')->cascadeOnDelete();
            $t->unsignedSmallInteger('sequence');
            $t->string('text', 500);
            $t->boolean('is_mandatory')->default(false);      // failing a mandatory item fails the inspection
            $t->boolean('is_critical')->default(false);       // failing a critical item raises a critical NCR
            $t->timestamps();
            $t->softDeletes();
        });

        Schema::table('inspections', function (Blueprint $t) {
            $t->string('title', 200)->nullable();
            $t->foreignId('checklist_id')->nullable()->constrained('checklists')->nullOnDelete();
            $t->string('location', 200)->nullable();
            $t->decimal('score', 5, 2)->nullable();
            $t->string('result', 12)->nullable();            // pass | conditional | fail
            $t->timestamp('completed_at')->nullable();
            $t->text('remarks')->nullable();
        });
        DB::statement("ALTER TABLE inspections MODIFY status VARCHAR(20) NOT NULL DEFAULT 'scheduled'");
        DB::statement('ALTER TABLE inspections MODIFY type VARCHAR(20) NOT NULL');

        Schema::table('checklist_items', function (Blueprint $t) {
            $t->boolean('is_mandatory')->default(false);
            $t->boolean('is_critical')->default(false);
            $t->unsignedSmallInteger('sequence')->default(0);
        });

        Schema::table('ncrs', function (Blueprint $t) {
            $t->string('ncr_no', 30)->nullable()->unique();
            $t->string('title', 200)->nullable();
            $t->string('category', 20)->default('workmanship');  // workmanship | material | design | documentation | safety | other
            $t->string('location', 200)->nullable();
            $t->foreignId('raised_by')->nullable()->constrained('users')->nullOnDelete();
            $t->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $t->date('due_date')->nullable();
            $t->text('root_cause')->nullable();
            $t->text('preventive_action')->nullable();
            $t->timestamp('closed_at')->nullable();
            $t->foreignId('closed_by')->nullable()->constrained('users')->nullOnDelete();
            $t->text('closure_remarks')->nullable();
        });
        DB::statement("ALTER TABLE ncrs MODIFY status VARCHAR(25) NOT NULL DEFAULT 'open'");   // open | in_progress | pending_verification | closed
        DB::statement("ALTER TABLE ncrs MODIFY severity VARCHAR(10) NOT NULL DEFAULT 'minor'");

        Schema::table('corrective_actions', function (Blueprint $t) {
            $t->string('type', 12)->default('corrective');      // corrective | preventive
            $t->timestamp('completed_at')->nullable();
            $t->text('completion_remarks')->nullable();
        });

        Schema::create('quality_activity', function (Blueprint $t) {
            $t->id();
            $t->string('entity_type', 20);                      // ncr | inspection
            $t->unsignedBigInteger('entity_id');
            $t->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('action', 30);
            $t->text('remarks')->nullable();
            $t->timestamps();
            $t->index(['entity_type', 'entity_id']);
        });

        // ---- standard checklist templates (editable): [name, type, category, description, items[[text, mandatory, critical]]]
        $templates = [
            ['Concrete pour inspection', 'work', 'structure', 'Pre-pour checks for slabs, beams, columns and footings', [
                ['Approved drawing / pour card available at location', 1, 0], ['Formwork aligned, level, tight and cleaned', 1, 0], ['Reinforcement as per drawing (dia, spacing, laps)', 1, 1],
                ['Cover blocks fixed (specified cover maintained)', 1, 0], ['Embedded items / sleeves / conduits in position', 0, 0], ['Concrete grade and slump verified on delivery', 1, 1],
                ['Cube moulds ready and cubes cast', 1, 0], ['Vibrator and curing arrangement available', 0, 0], ['Safety: staging, edge protection, lighting adequate', 0, 0],
            ]],
            ['Reinforcement (rebar) check', 'work', 'structure', 'Steel fixing verification before shuttering close', [
                ['Bar diameter and grade as per BBS / drawing', 1, 1], ['Spacing and number of bars correct', 1, 0], ['Lap length and staggering as per spec', 1, 0],
                ['Stirrup / tie spacing and hooks correct', 1, 0], ['Bars free from rust, oil and loose scale', 0, 0], ['Test certificates for steel available', 1, 0],
            ]],
            ['Brickwork / blockwork', 'work', 'masonry', 'Wall construction quality checks', [
                ['Bricks / blocks of approved type and size', 1, 0], ['Mortar mix ratio and consistency correct', 1, 0], ['Joints filled, 10 mm thickness maintained', 0, 0],
                ['Wall plumb, level and in line (tolerance checked)', 1, 0], ['Bonding / toothing and lintel provisions done', 0, 0], ['Curing started and continued', 0, 0],
            ]],
            ['Plastering & finishing', 'work', 'finishing', 'Internal / external plaster inspection', [
                ['Surface prepared (cleaned, wetted, hacked)', 1, 0], ['Plaster thickness within spec', 1, 0], ['Surface plumb and flat (2 m straight-edge)', 1, 0],
                ['No cracks, hollow sound or honeycombing', 1, 0], ['Corners and edges true', 0, 0], ['Curing done for required days', 0, 0],
            ]],
            ['Waterproofing', 'work', 'finishing', 'Terrace / toilet / basement waterproofing', [
                ['Substrate clean, dry and sloped correctly', 1, 0], ['Approved waterproofing material used (batch verified)', 1, 1], ['Coats applied and cured per manufacturer', 1, 0],
                ['Upturn / skirting and joints treated', 1, 0], ['Ponding test done (24–48 h) with no leakage', 1, 1], ['Protection screed / tiles laid after test', 0, 0],
            ]],
            ['Material receipt — cement & steel', 'material', 'materials', 'Inward inspection at site stores', [
                ['Supplier invoice / delivery challan matches PO', 1, 0], ['Brand, grade and batch as approved', 1, 1], ['Quantity received matches challan', 1, 0],
                ['Packing intact, no damage or moisture', 1, 0], ['Manufacturer test certificate received', 1, 0], ['Samples taken for testing where required', 0, 0],
            ]],
            ['Formwork & shuttering', 'work', 'structure', 'Shuttering readiness check', [
                ['Centering props / staging stable and braced', 1, 1], ['Formwork joints tight, no leakage gaps', 1, 0], ['Shuttering oil / release agent applied', 0, 0],
                ['Dimensions and levels checked', 1, 0], ['Camber / cut-outs as per drawing', 0, 0],
            ]],
            ['Site quality audit (monthly)', 'site_audit', 'general', 'General site quality system audit', [
                ['Approved drawings and specs available and current', 1, 0], ['Inspection and test plan being followed', 1, 0], ['Material storage as per norms (cement, steel, aggregates)', 0, 0],
                ['Test records (cubes, soil, steel) maintained', 1, 0], ['Open NCRs reviewed and being closed on time', 1, 0], ['Housekeeping and site cleanliness', 0, 0],
            ]],
        ];
        foreach ($templates as [$name, $type, $cat, $desc, $items]) {
            $id = DB::table('checklists')->insertGetId(['name' => $name, 'category' => $cat, 'type' => $type, 'description' => $desc, 'is_active' => 1, 'version' => 1, 'created_at' => now(), 'updated_at' => now()]);
            foreach ($items as $i => [$text, $mand, $crit]) {
                DB::table('checklist_template_items')->insert(['checklist_id' => $id, 'sequence' => $i + 1, 'text' => $text, 'is_mandatory' => $mand, 'is_critical' => $crit, 'created_at' => now(), 'updated_at' => now()]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('quality_activity');
        Schema::dropIfExists('checklist_template_items');
    }
};
