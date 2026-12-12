<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectTeam extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'user_id', 'role_in_project'];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
