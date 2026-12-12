<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // GST tax invoices: header totals + line items. `amount` stays the grand total.
        Schema::table('invoices', function (Blueprint $table) {
            $table->date('invoice_date')->nullable()->after('invoice_number');
            $table->enum('supply_type', ['intra_state', 'inter_state', 'exempt'])->default('intra_state')->after('invoice_date');
            $table->string('place_of_supply', 2)->nullable()->after('supply_type'); // GST state code
            $table->decimal('subtotal', 16, 2)->default(0)->after('amount');
            $table->decimal('cgst', 14, 2)->default(0)->after('subtotal');
            $table->decimal('sgst', 14, 2)->default(0)->after('cgst');
            $table->decimal('igst', 14, 2)->default(0)->after('sgst');
            $table->decimal('retention_amount', 14, 2)->default(0)->after('igst');
            $table->text('notes')->nullable()->after('status');
        });

        Schema::create('invoice_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->constrained()->cascadeOnDelete();
            $table->string('description', 500);
            $table->string('hsn_sac', 10)->nullable();
            $table->decimal('quantity', 14, 3)->default(1);
            $table->string('unit', 20)->nullable();
            $table->decimal('rate', 14, 2);
            $table->decimal('gst_rate', 5, 2)->default(18);
            $table->decimal('taxable_amount', 16, 2);
            $table->decimal('tax_amount', 14, 2);
        });

        Schema::table('cost_centers', function (Blueprint $table) {
            $table->string('description', 500)->nullable()->after('code');
            $table->unique(['project_id', 'code']);
        });

        // Budget allocation: project budget split by category (and optionally cost center).
        Schema::create('budget_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->foreignId('cost_center_id')->nullable()->constrained('cost_centers')->nullOnDelete();
            $table->enum('category', ['material', 'labour', 'subcontract', 'equipment', 'overheads', 'site_expenses', 'other']);
            $table->decimal('amount', 16, 2);
            $table->string('notes', 500)->nullable();
            $table->timestamps();
            $table->unique(['project_id', 'cost_center_id', 'category']);
        });

        Schema::table('expenses', function (Blueprint $table) {
            $table->string('description', 500)->nullable()->after('category');
            $table->string('vendor_name', 150)->nullable()->after('description');
            $table->string('bill_no', 60)->nullable()->after('vendor_name');
            $table->enum('payment_mode', ['cash', 'bank_transfer', 'upi', 'cheque', 'card', 'petty_cash'])->default('cash')->after('amount');
            $table->string('rejection_reason', 500)->nullable()->after('status');
        });

        // Petty cash becomes a per-project ledger: funds in, spends out, returns.
        Schema::table('petty_cash', function (Blueprint $table) {
            $table->enum('type', ['fund', 'expense', 'return'])->default('expense')->after('project_id');
            $table->string('voucher_no', 30)->nullable()->after('type');
            $table->string('category', 100)->nullable()->after('voucher_no');
            $table->foreignId('expense_id')->nullable()->after('handled_by')->constrained('expenses')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('petty_cash', function (Blueprint $table) {
            $table->dropConstrainedForeignId('expense_id');
            $table->dropColumn(['type', 'voucher_no', 'category']);
        });
        Schema::table('expenses', function (Blueprint $table) {
            $table->dropColumn(['description', 'vendor_name', 'bill_no', 'payment_mode', 'rejection_reason']);
        });
        Schema::dropIfExists('budget_lines');
        Schema::table('cost_centers', function (Blueprint $table) {
            $table->dropUnique(['project_id', 'code']);
            $table->dropColumn('description');
        });
        Schema::dropIfExists('invoice_items');
        Schema::table('invoices', function (Blueprint $table) {
            $table->dropColumn(['invoice_date', 'supply_type', 'place_of_supply', 'subtotal', 'cgst', 'sgst', 'igst', 'retention_amount', 'notes']);
        });
    }
};
