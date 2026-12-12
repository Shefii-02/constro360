<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Ncr extends Model
{
    public $timestamps = false;

    protected $table = 'ncrs';

    protected $fillable = ['project_id', 'inspection_id', 'description', 'severity', 'status'];

    public function inspection(): BelongsTo
    {
        return $this->belongsTo(Inspection::class);
    }

    public function correctiveActions(): HasMany
    {
        return $this->hasMany(CorrectiveAction::class);
    }

    public function isResolved(): bool
    {
        return $this->correctiveActions()->exists()
            && ! $this->correctiveActions()->where('status', '!=', 'completed')->exists();
    }
}
