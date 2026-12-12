<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Client extends Model
{
    protected $fillable = ['client_code', 'client_type', 'name', 'company_name', 'email', 'phone', 'website', 'type', 'gstin', 'tax_type', 'tax_number', 'industry', 'source', 'notes', 'created_by', 'pan', 'billing_address', 'status'];

    use SoftDeletes;

    public function contacts(): HasMany
    {
        return $this->hasMany(ClientContact::class);
    }

    public function addresses(): HasMany
    {
        return $this->hasMany(ClientAddress::class);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(ClientDocument::class);
    }
}
