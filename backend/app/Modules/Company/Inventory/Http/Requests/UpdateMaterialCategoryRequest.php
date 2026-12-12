<?php

namespace App\Modules\Company\Inventory\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMaterialCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        // return $this->user()->can('update', $this->route('material_category'));
        return true;
    }

    public function rules(): array
    {
        $categoryId = $this->route('material_category')->id;

        return [
            'code' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('material_categories', 'code')
                    ->whereNull('deleted_at')
                    ->ignore($categoryId),
            ],
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('material_categories', 'name')
                    ->whereNull('deleted_at')
                    ->ignore($categoryId),
            ],
            'description' => ['nullable', 'string', 'max:2000'],
            'is_subcontracted' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
