<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClientContact extends Model
{
    protected $fillable = [
        'client_id', 'name', 'designation', 'department', 'phone', 'alternate_phone', 'whatsapp_number',
        'preferred_contact_method', 'email', 'notes', 'is_primary', 'status',
    ];

    protected $casts = ['is_primary' => 'boolean'];

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }
}
