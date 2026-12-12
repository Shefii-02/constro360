<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Models;

use App\Models\Material;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class MaterialCategory extends Model
{
    public $timestamps = false;

    use SoftDeletes;

    protected $fillable = ['code','name', 'slug', 'description', 'is_subcontracted', 'sort_order', 'is_active',];
      protected $casts = [
        'is_subcontracted' => 'boolean',
        'is_active' => 'boolean',
        'sort_order' => 'integer',
    ];


    public function materials()
    {
        // Uncomment once the `materials` table exists (next Master Data step):
        return $this->hasMany(Material::class, 'category_id');
    }

      protected static function booted(): void
    {
        static::creating(function (self $category) {
            if (is_null($category->sort_order)) {
                $category->sort_order = (int) static::withTrashed()->max('sort_order') + 1;
            }
        });
    }
}
