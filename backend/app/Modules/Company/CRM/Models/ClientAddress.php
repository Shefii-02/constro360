<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ClientAddress extends Model
{
    use SoftDeletes;

    protected $fillable = ['client_id', 'type', 'label', 'line1', 'line2', 'city', 'state', 'pincode', 'country', 'gstin', 'is_primary'];

    protected $casts = ['is_primary' => 'boolean'];
}
