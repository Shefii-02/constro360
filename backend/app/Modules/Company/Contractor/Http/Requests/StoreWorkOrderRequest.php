<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreWorkOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'contractor_id' => ['required', 'integer', 'exists:contractors,id'],
            'scope_of_work' => ['nullable', 'string'],
            'value' => ['required', 'numeric', 'gt:0'],
            'retention_percent' => ['nullable', 'numeric', 'between:0,20'],
            'tds_percent' => ['nullable', 'numeric', 'between:0,20'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
        ];
    }
}
