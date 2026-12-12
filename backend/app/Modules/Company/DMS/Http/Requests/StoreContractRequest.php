<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreContractRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'party_type' => ['required', 'in:client,vendor,contractor'],
            'party_id' => ['required', 'integer'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'file_url' => ['nullable', 'string', 'max:500'],
        ];
    }
}
