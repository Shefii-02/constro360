<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Extends the `vendors` stub table (created early for Estimation's
 * Vendor Rate Comparison, migration 000009) with the real model + all
 * of its relationships. The table itself is widened by a migration in
 * this module — see 2026_07_14_000032_extend_vendors_table.php.
 */
class Vendor extends Model
{
    protected $fillable = [
        'code',
        'name',
        'category_id',
        'gstin',
        'tax_number',
        'contact_person',
        'email',
        'phone',
        'alternate_phone',
        'address',
        'notes',
        'status',
        'onboarded_at',
    ];

    protected $casts = ['onboarded_at' => 'datetime'];

    use SoftDeletes;

    public function category(): BelongsTo
    {
        return $this->belongsTo(VendorCategory::class, 'category_id');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(VendorDocument::class);
    }

    public function scorecards(): HasMany
    {
        return $this->hasMany(VendorScorecard::class);
    }

    public function agreements(): HasMany
    {
        return $this->hasMany(VendorAgreement::class);
    }

    public function quotations(): HasMany
    {
        return $this->hasMany(Quotation::class);
    }

    public function portalUsers(): HasMany
    {
        return $this->hasMany(VendorPortalUser::class);
    }

    public function averageRating(): ?float
    {
        return $this->scorecards()->avg('overall_rating');
    }

    public function materialRates()
    {
        return $this->hasMany(VendorMaterialRate::class);
    }
}
