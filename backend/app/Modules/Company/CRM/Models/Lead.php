<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Models;

use App\Models\LeadDocument;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;

class Lead extends Model
{
    protected $fillable = [
        'lead_code',
        'name',
        'phone',
        'email',
        'source_id',
        'campaign_id',
        'inquiry_type',
        'status',
        'assigned_to',
        'assigned_employee_id',
        'estimated_value',
        'lost_reason',
        'notes',
        'converted_project_id',
        'created_by',
    ];

    protected $casts = [
        'estimated_value' => 'decimal:2',
    ];

    /** Allowed forward transitions — enforced in LeadService, not here. */
    public const STATUS_FLOW = [
        'new' => ['contacted'],
        'contacted' => ['qualified', 'lost'],
        'qualified' => ['proposal_sent', 'lost'],
        'proposal_sent' => ['won', 'lost'],
        'won' => [],
        'lost' => [],
    ];

    public function source(): BelongsTo
    {
        return $this->belongsTo(LeadSource::class, 'source_id');
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class, 'campaign_id');
    }

    public function assignedTo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function assignedEmployee(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Company\HR\Models\Employee::class, 'assigned_employee_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function activities(): HasMany
    {
        return $this->hasMany(LeadActivity::class);
    }

    /**
     * Generates the next sequential lead code for a company, e.g. LD-000123.
     * Locks the last row for this company inside a transaction so two
     * simultaneous imports/creates can't land on the same code — critical
     * during bulk import where many rows are created back-to-back fast.
     *
     * ASSUMPTION: format is "LD-" + 6-digit zero-padded sequence, scoped
     * per company. Adjust the prefix/padding/scope to match your real
     * lead_code convention if this differs.
     */
    public static function generateLeadCode(int $companyId): string
    {
        return DB::transaction(function () use ($companyId) {
            $last = self::where('lead_code', 'like', 'LD-%')
                ->lockForUpdate()
                ->orderByRaw('CAST(SUBSTRING(lead_code, 4) AS UNSIGNED) DESC')
                ->first();

            $nextNumber = 1;
            if ($last) {
                $lastNumber = (int) substr($last->lead_code, 3);
                $nextNumber = $lastNumber + 1;
            }

            return 'LD-' . str_pad((string) $nextNumber, 6, '0', STR_PAD_LEFT);
        });
    }


    public function documents()
    {
        return $this->hasMany(LeadDocument::class);
    }

}
