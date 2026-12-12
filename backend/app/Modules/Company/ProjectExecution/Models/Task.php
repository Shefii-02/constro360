<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Task extends Model
{
    use \Illuminate\Database\Eloquent\SoftDeletes;

    protected $fillable = ['project_id', 'assigned_to', 'created_by', 'title', 'description', 'priority', 'due_date', 'status', 'completed_at'];

    protected $casts = ['due_date' => 'date:Y-m-d', 'completed_at' => 'datetime'];

    public function assignedTo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
