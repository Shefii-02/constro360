<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreScorecardRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'period' => ['required', 'string', 'max:20'],
            'delivery_score' => ['required', 'numeric', 'min:0', 'max:10'],
            'quality_score' => ['required', 'numeric', 'min:0', 'max:10'],
        ];
    }
}
