<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DailyOutput extends Model
{
    public $timestamps = false;

    protected $table = 'daily_output';

    protected $fillable = ['labourer_id', 'project_id', 'date', 'task_id', 'output_qty', 'unit'];

    protected $casts = [
        'date' => 'date:Y-m-d',
        'output_qty' => 'decimal:3',
    ];

    public function labourer(): BelongsTo
    {
        return $this->belongsTo(Labourer::class);
    }
}
