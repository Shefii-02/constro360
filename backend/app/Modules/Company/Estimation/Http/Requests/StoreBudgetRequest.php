<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreBudgetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'boq_id' => ['required', 'integer', 'exists:boqs,id'],
            'project_id' => ['nullable', 'integer'],
        ];
    }
}
