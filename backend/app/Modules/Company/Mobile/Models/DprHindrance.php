<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Models;

use Illuminate\Database\Eloquent\Model;

class DprHindrance extends Model
{
    public const TYPES = ['weather', 'material_shortage', 'labour_shortage', 'equipment', 'design_change', 'client', 'permit', 'other'];

    protected $table = 'dpr_hindrances';

    protected $fillable = ['dpr_id', 'type', 'description', 'hours_lost'];

    protected $casts = ['hours_lost' => 'float'];
}
