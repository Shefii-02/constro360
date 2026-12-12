<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Expands lead_activities to the richer activity-log spec (subject,
 * description, a single activity_at timestamp, next_follow_up_at,
 * assigned_to, priority, attachment) without dropping the original columns
 * — scheduled_at, completed_at, location, attendees, and notes stay in
 * place so existing rows keep working. Point new UI at the new columns;
 * backfill/drop the old ones in a follow-up migration once you've
 * confirmed nothing else reads them.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('lead_activities', function (Blueprint $table) {
            $table->string('subject')->nullable()->after('type');
            $table->text('description')->nullable()->after('subject');
            $table->dateTime('activity_at')->nullable()->after('description');
            $table->dateTime('next_follow_up_at')->nullable()->after('activity_at');
            $table->unsignedBigInteger('assigned_to')->nullable()->after('next_follow_up_at');
            $table->enum('priority', ['low', 'medium', 'high'])->default('medium')->after('assigned_to');
            $table->string('attachment_path')->nullable()->after('priority');

            $table->foreign('assigned_to')->references('id')->on('users')->nullOnDelete();
            $table->index('activity_at');
            $table->index('next_follow_up_at');
        });

        // Widen `type` to the union of old + new activity types, so rows
        // already using e.g. 'reminder' stay valid.
        DB::statement("ALTER TABLE lead_activities MODIFY type ENUM(
            'call','whatsapp','email','meeting','site_visit','note','followup','reminder'
        ) NOT NULL");

        // Widen `outcome` the same way (old + new values).
        DB::statement("ALTER TABLE lead_activities MODIFY outcome ENUM(
            'connected','no_answer','rescheduled','completed',
            'interested','not_interested','follow_up_required'
        ) NULL");
    }

    public function down(): void
    {
        Schema::table('lead_activities', function (Blueprint $table) {
            $table->dropForeign(['assigned_to']);
            $table->dropColumn([
                'subject', 'description', 'activity_at', 'next_follow_up_at',
                'assigned_to', 'priority', 'attachment_path',
            ]);
        });

        DB::statement("ALTER TABLE lead_activities MODIFY type ENUM('call','meeting','followup','reminder','email') NOT NULL");
        DB::statement("ALTER TABLE lead_activities MODIFY outcome ENUM('connected','no_answer','rescheduled','completed') NULL");
    }
};
