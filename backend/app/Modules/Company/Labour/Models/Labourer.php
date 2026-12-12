<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Labourer extends Model
{
    public $timestamps = false;
    use SoftDeletes;

    protected $fillable = ['name', 'phone', 'skill_category_id', 'id_proof_no', 'join_date', 'status'];

    protected $casts = ['join_date' => 'date:Y-m-d'];

    public function skillCategory(): BelongsTo
    {
        return $this->belongsTo(SkillCategory::class, 'skill_category_id');
    }

    public function primarySkill(): BelongsTo
    {
        return $this->belongsTo(
            SkillCategory::class,
            'skill_category_id'
        );
    }

    public function skills(): BelongsToMany
    {
        return $this->belongsToMany(
            SkillCategory::class,
            'labour_skills',
            'labourer_id',
            'skill_category_id'
        )->withTimestamps();
    }

    public function subSkills(): BelongsToMany
    {
        return $this->skills()
            ->where('skill_categories.id', '!=', $this->skill_category_id);
    }

    public function attendance(): HasMany
    {
        return $this->hasMany(Attendance::class);
    }

    public function dailyOutputs(): HasMany
    {
        return $this->hasMany(DailyOutput::class);
    }

    public function wages(): HasMany
    {
        return $this->hasMany(Wage::class);
    }
}
