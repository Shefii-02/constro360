<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Models;

use App\Models\User;
use App\Modules\Company\CRM\Models\Client;
use App\Modules\Company\CRM\Models\Lead;
use App\Modules\Company\Estimation\Models\Boq;
use App\Modules\Company\Estimation\Models\Budget;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Project extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'client_id', 'proposal_id', 'project_code', 'name', 'site_address',
        'start_date', 'end_date', 'status', 'budget_id', 'project_manager_id', 'contract_value',
    ];

    protected $casts = [
        'start_date' => 'date:Y-m-d',
        'end_date' => 'date:Y-m-d',
        'contract_value' => 'float',
    ];

    public const STATUS_FLOW = [
        'planning' => ['active', 'cancelled'],
        'active' => ['on_hold', 'completed', 'cancelled'],
        'on_hold' => ['active', 'cancelled'],
        'completed' => [],
        'cancelled' => [],
    ];

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function projectManager(): BelongsTo
    {
        return $this->belongsTo(User::class, 'project_manager_id');
    }

    public function budget(): BelongsTo
    {
        return $this->belongsTo(Budget::class);
    }

    public function leads(): HasMany
    {
        return $this->hasMany(Lead::class, 'converted_project_id');
    }

    public function boqs(): HasMany
    {
        return $this->hasMany(Boq::class);
    }

    public function team(): HasMany
    {
        return $this->hasMany(ProjectTeam::class);
    }

    public function wbsItems(): HasMany
    {
        return $this->hasMany(WbsItem::class);
    }

    public function milestones(): HasMany
    {
        return $this->hasMany(Milestone::class);
    }

    public function delays(): HasMany
    {
        return $this->hasMany(Delay::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function issues(): HasMany
    {
        return $this->hasMany(Issue::class);
    }

    public function progressUpdates(): HasMany
    {
        return $this->hasMany(ProgressUpdate::class);
    }
}
