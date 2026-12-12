<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class SafetyCertification extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'labourer_id', 'user_id', 'holder_name', 'certificate_name', 'issuer',
        'certificate_no', 'issue_date', 'expiry_date',
    ];

    protected $casts = ['issue_date' => 'date:Y-m-d', 'expiry_date' => 'date:Y-m-d'];

    public function status(): string
    {
        if (! $this->expiry_date) {
            return 'valid';
        }
        if ($this->expiry_date->isPast()) {
            return 'expired';
        }

        return $this->expiry_date->lte(now()->addDays(30)) ? 'expiring_soon' : 'valid';
    }
}
