<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Models;

use Illuminate\Database\Eloquent\Model;

class HandoverItem extends Model
{
    protected $fillable = ['checklist_id', 'section', 'title', 'sequence', 'is_done', 'done_by', 'done_at', 'remarks'];

    protected $casts = ['is_done' => 'boolean', 'done_at' => 'datetime'];
}
