<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class EnqueueSyncRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'action_type' => ['required', 'string', 'max:100'],
            'payload' => ['required', 'array'],
        ];
    }
}
