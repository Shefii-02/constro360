<?php

declare(strict_types=1);

namespace App\Modules\Company\ExecutiveBI\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreAiAlertRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'alert_type' => ['required', 'string', 'max:50'],
            'severity' => ['required', 'in:info,warning,critical'],
            'message' => ['required', 'string'],
        ];
    }
}
