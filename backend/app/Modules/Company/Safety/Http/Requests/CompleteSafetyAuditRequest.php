<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class CompleteSafetyAuditRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'results' => ['required', 'array', 'min:1'],
            'results.*.item' => ['required', 'string', 'max:255'],
            'results.*.result' => ['required', 'in:pass,fail,na'],
            'results.*.remarks' => ['nullable', 'string', 'max:1000'],
            'remarks' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
