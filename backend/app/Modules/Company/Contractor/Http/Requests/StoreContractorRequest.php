<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreContractorRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],
            'trade_type' => ['nullable', 'string', 'max:100'],
            'contact_info' => ['nullable', 'string', 'max:255'],
        ];
    }
}
