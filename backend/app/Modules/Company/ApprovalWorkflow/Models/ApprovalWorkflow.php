<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ApprovalWorkflow extends Model
{
    public $timestamps = false;

    protected $table = 'approval_workflows';

    protected $fillable = ['module_name', 'name', 'levels_count'];

    public function levels(): HasMany
    {
        return $this->hasMany(ApprovalLevel::class, 'workflow_id')->orderBy('sequence');
    }

    public function requests(): HasMany
    {
        return $this->hasMany(ApprovalRequest::class, 'workflow_id');
    }
}
