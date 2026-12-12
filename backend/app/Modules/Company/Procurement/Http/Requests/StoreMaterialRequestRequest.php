<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreMaterialRequestRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'material_id' => ['required', 'integer', 'exists:material_master,id'],
            'quantity' => ['required', 'numeric', 'min:0.001'],
            'required_by_date' => ['nullable', 'date'],
        ];
    }
}
