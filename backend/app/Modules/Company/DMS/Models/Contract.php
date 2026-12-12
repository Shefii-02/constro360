<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Models;

use Illuminate\Database\Eloquent\Model;

class Contract extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'party_type', 'party_id', 'contract_number', 'start_date', 'end_date', 'file_url'];

    protected $casts = [
        'start_date' => 'date:Y-m-d',
        'end_date' => 'date:Y-m-d',
    ];
}
