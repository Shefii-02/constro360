<?php

namespace App\Modules\Company\Inventory\Http\Requests;

use App\Modules\Company\Inventory\Models\MaterialCategory;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMaterialCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        // return $this->user()->can('create', MaterialCategory::class);
        return true;
    }

    public function rules(): array
    {

        return [
            'code' => [
                'required',
                'string',
                'max:255',
                Rule::unique('material_categories', 'code')
                    ->whereNull('deleted_at'),
            ],
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('material_categories', 'name')
                    ->whereNull('deleted_at'),
            ],
            'description' => ['nullable', 'string', 'max:2000'],
            'is_subcontracted' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
