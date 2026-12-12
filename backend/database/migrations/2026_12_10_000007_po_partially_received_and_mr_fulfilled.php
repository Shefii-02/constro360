<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE purchase_orders MODIFY status ENUM('draft','sent','acknowledged','partially_received','completed','cancelled') NOT NULL DEFAULT 'draft'");

        // POs that already took some (but not all) goods.
        DB::statement("UPDATE purchase_orders po SET po.status = 'partially_received'
            WHERE po.status IN ('sent','acknowledged')
              AND EXISTS (SELECT 1 FROM grn_items gi JOIN po_items pi ON pi.id = gi.po_item_id WHERE pi.po_id = po.id AND gi.accepted_qty > 0)");

        // Material requests whose purchase order is already fully received.
        DB::statement("UPDATE material_requests mr
            JOIN purchase_requisitions pr ON pr.material_request_id = mr.id
            JOIN purchase_orders po ON po.requisition_id = pr.id AND po.status = 'completed'
            SET mr.status = 'fulfilled'
            WHERE mr.status = 'approved'");
    }

    public function down(): void
    {
    }
};
