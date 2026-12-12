<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class UpdateBoqRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'nullable', 'string', 'max:200'],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'project_id' => ['sometimes', 'nullable', 'integer', 'exists:projects,id'],
            'lead_id' => ['sometimes', 'nullable', 'integer', 'exists:leads,id'],
        ];
    }
}
