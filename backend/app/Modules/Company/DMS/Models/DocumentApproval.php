<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DocumentApproval extends Model
{
    public $timestamps = false;

    protected $fillable = ['document_id', 'approver_id', 'status', 'signed_at', 'signature_url'];

    protected $casts = ['signed_at' => 'datetime'];

    public function document(): BelongsTo
    {
        return $this->belongsTo(Document::class);
    }
}
