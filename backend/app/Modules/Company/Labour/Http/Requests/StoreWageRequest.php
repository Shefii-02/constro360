<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreWageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'labourer_id' => ['required', 'integer', 'exists:labourers,id'],
            'period_start' => ['required', 'date'],
            'period_end' => ['required', 'date', 'after_or_equal:period_start'],
            'base_amount' => ['required', 'numeric', 'min:0'],
            'overtime_amount' => ['nullable', 'numeric', 'min:0'],
            'deductions' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}
