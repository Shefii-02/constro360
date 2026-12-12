<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Campaign extends Model
{
    protected $fillable = ['name', 'channel', 'start_date', 'end_date', 'budget', 'status', 'created_by'];

    protected $casts = [
        'start_date' => 'date:Y-m-d',
        'end_date' => 'date:Y-m-d',
        'budget' => 'decimal:2',
    ];

    public function leads(): HasMany
    {
        return $this->hasMany(Lead::class, 'campaign_id');
    }
}
