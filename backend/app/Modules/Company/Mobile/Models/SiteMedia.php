<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SiteMedia extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'related_type', 'related_id', 'file_url', 'file_path', 'mime', 'size_bytes', 'latitude', 'longitude', 'accuracy_m', 'captured_at', 'caption', 'phase', 'type', 'uploaded_by', 'uploaded_at'];

    protected $casts = ['uploaded_at' => 'datetime', 'captured_at' => 'datetime', 'latitude' => 'float', 'longitude' => 'float', 'accuracy_m' => 'float'];

    public function uploadedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }
}
