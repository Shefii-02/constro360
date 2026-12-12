<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class HandoverChecklist extends Model
{
    use SoftDeletes;

    /** Starting point for a building handover; teams add or remove items afterwards. */
    public const STANDARD_ITEMS = [
        'Documents' => ['As-built drawings handed over', 'O&M manuals and warranty cards', 'Test and commissioning certificates', 'Completion / occupancy certificate applied or received', 'Material and equipment warranty register'],
        'Inspections' => ['Final inspection with client completed', 'All snags closed or accepted', 'Structural and waterproofing tests signed off', 'Fire safety systems tested'],
        'Utilities' => ['Electrical: meter, DB labelling, earthing test', 'Water supply and drainage tested', 'Lifts / pumps / DG commissioned', 'Utility connections transferred to client'],
        'Site' => ['Site cleaned, debris and temporary works removed', 'Keys, access cards and key schedule handed over', 'Spare materials and attic stock handed over'],
        'Training' => ['Client / facility team trained on systems'],
    ];

    protected $fillable = ['project_id', 'name', 'status', 'signed_off_by_name', 'signed_off_by', 'signed_off_at', 'remarks', 'created_by'];

    protected $casts = ['signed_off_at' => 'datetime'];

    public function items(): HasMany
    {
        return $this->hasMany(HandoverItem::class, 'checklist_id')->orderBy('sequence')->orderBy('id');
    }
}
