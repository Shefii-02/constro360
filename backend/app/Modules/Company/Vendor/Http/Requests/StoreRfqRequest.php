<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreRfqRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'title' => ['required', 'string', 'max:200'],
            'due_date' => ['nullable', 'date'],
            'vendor_ids' => ['required', 'array', 'min:1'],
            'vendor_ids.*' => ['integer', 'exists:vendors,id'],
        ];
    }
}
