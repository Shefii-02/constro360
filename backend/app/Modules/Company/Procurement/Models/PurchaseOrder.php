<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Models;

use App\Modules\Company\Vendor\Models\Vendor;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PurchaseOrder extends Model
{
    public $timestamps = false;

    protected $fillable = ['requisition_id', 'vendor_id', 'po_number', 'status', 'total_amount', 'created_by', 'approved_by'];

    protected $casts = ['total_amount' => 'decimal:2'];

    public function requisition(): BelongsTo
    {
        return $this->belongsTo(PurchaseRequisition::class, 'requisition_id');
    }

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(PoItem::class, 'po_id');
    }

    public function goodsReceiptNotes(): HasMany
    {
        return $this->hasMany(GoodsReceiptNote::class, 'po_id');
    }

    public function totalReceivedFor(int $poItemId): float
    {
        return (float) GrnItem::query()
            ->where('po_item_id', $poItemId)
            ->sum('accepted_qty');
    }
}
