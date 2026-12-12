<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreCorrectiveActionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'action_description' => ['required', 'string'],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'due_date' => ['nullable', 'date'],
        ];
    }
}
