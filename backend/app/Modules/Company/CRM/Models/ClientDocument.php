<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClientDocument extends Model
{
    use \Illuminate\Database\Eloquent\SoftDeletes;

    protected $fillable = ['client_id', 'doc_type', 'name', 'file_url', 'file_name', 'mime_type', 'file_size', 'description', 'uploaded_by'];

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }
}
