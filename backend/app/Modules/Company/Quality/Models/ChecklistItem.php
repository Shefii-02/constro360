<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ChecklistItem extends Model
{
    public $timestamps = false;

    protected $fillable = ['checklist_id', 'inspection_id', 'item_text', 'result', 'remarks'];

    public function checklist(): BelongsTo
    {
        return $this->belongsTo(Checklist::class);
    }

    public function inspection(): BelongsTo
    {
        return $this->belongsTo(Inspection::class);
    }
}
