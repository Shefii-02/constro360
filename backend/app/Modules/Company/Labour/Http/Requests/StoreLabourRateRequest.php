<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreLabourRateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'labour_type_id' => [
                'required',
                'integer',
                'exists:labour_types,id',
            ],

            'rate' => [
                'required',
                'numeric',
                'min:0',
            ],

            'effective_from' => [
                'required',
                'date',
            ],

            'effective_to' => [
                'nullable',
                'date',
                'after_or_equal:effective_from',
            ],

            'source' => [
                'required',
                'string',
                'max:50',
            ],

            'notes' => [
                'nullable',
                'string',
            ],

            'status' => [
                'nullable',
                'in:active,inactive',
            ],
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'source' => $this->source ?: 'contract',
            'status' => $this->status ?: 'active',
        ]);
    }
}
