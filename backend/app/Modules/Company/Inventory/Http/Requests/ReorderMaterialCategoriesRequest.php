<?php
namespace App\Modules\Company\Inventory\Http\Requests;

use App\Modules\Company\Inventory\Models\MaterialCategory;
use Illuminate\Foundation\Http\FormRequest;

class ReorderMaterialCategoriesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['required', 'integer', 'exists:material_categories,id'],
            'items.*.sort_order' => ['required', 'integer', 'min:0'],
        ];
    }
}
