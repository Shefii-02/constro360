<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreContractorEvaluationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'rating' => ['required', 'numeric', 'min:0', 'max:5'],
            'remarks' => ['nullable', 'string'],
        ];
    }
}
