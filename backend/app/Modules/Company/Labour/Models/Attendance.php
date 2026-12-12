<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Attendance extends Model
{
    protected $table = 'attendance';

    public $timestamps = false;

    protected $fillable = ['labourer_id', 'project_id', 'date', 'shift_id', 'status', 'marked_by'];

    protected $casts = ['date' => 'date:Y-m-d'];

    public function labourer(): BelongsTo
    {
        return $this->belongsTo(Labourer::class);
    }

    public function shift(): BelongsTo
    {
        return $this->belongsTo(Shift::class);
    }
}
