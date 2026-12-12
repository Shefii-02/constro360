<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreRateAnalysisRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'analysis_details' => ['required', 'array'],
            'effective_date' => ['required', 'date'],
        ];
    }
}
