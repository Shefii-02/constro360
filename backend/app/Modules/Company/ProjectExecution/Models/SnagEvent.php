<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SnagEvent extends Model
{
    public $timestamps = false;

    protected $fillable = ['snag_id', 'user_id', 'action', 'from_status', 'to_status', 'note'];

    protected $casts = ['created_at' => 'datetime'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
