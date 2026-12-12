<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VendorPortalUser extends Model
{
    public $timestamps = false;

    protected $fillable = ['vendor_id', 'name', 'email', 'login_credentials_ref'];

    protected $hidden = ['login_credentials_ref'];

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }
}
