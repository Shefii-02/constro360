<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DocumentVersion extends Model
{
    public $timestamps = false;

    protected $fillable = ['document_id', 'version_no', 'file_url', 'changed_by', 'changed_at'];

    protected $casts = ['changed_at' => 'datetime'];

    public function document(): BelongsTo
    {
        return $this->belongsTo(Document::class);
    }
}
