<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreDelayRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'activity_id' => ['nullable', 'integer', 'exists:activities,id'],
            'reason' => ['required', 'string'],
            'delay_days' => ['required', 'integer', 'min:1'],
        ];
    }
}
