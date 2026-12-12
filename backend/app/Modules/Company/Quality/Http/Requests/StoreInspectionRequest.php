<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreInspectionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'type' => ['required', 'in:material,work,site_audit'],
            'inspection_date' => ['required', 'date'],
            'inspector_id' => ['nullable', 'integer', 'exists:users,id'],
        ];
    }
}
