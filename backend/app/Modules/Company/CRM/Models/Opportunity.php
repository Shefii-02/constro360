<?php

namespace App\Modules\Company\CRM\Models;

use App\Models\User;
use App\Modules\Company\CRM\Models\Client;
use App\Modules\Company\CRM\Models\Lead;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Opportunity extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'client_id', 'lead_id', 'opportunity_number', 'title', 'project_type',
        'location', 'estimated_area', 'estimated_value', 'expected_start_date',
        'status', 'stage', 'probability', 'assigned_to', 'notes',
    ];

    protected $casts = [
        'estimated_area' => 'decimal:2',
        'estimated_value' => 'decimal:2',
        'expected_start_date' => 'date:Y-m-d',
        'probability' => 'integer',
    ];

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function lead()
    {
        return $this->belongsTo(Lead::class);
    }

    public function assignedTo()
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }
}
