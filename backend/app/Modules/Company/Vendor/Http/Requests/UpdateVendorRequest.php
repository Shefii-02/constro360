<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateVendorRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:255',
            ],

            'category_id' => [
                'sometimes',
                'required',
                'integer',
                'exists:vendor_categories,id',
            ],

            'gstin' => [
                'nullable',
                'regex:'.\App\Support\Formats::GSTIN,
            ],

            'tax_number' => [
                'nullable',
                'string',
                'max:100',
            ],

            'contact_person' => [
                'nullable',
                'string',
                'max:255',
            ],

            'email' => [
                'nullable',
                'email',
                'max:255',
            ],

            'phone' => [
                'nullable',
                'regex:'.\App\Support\Formats::PHONE,
            ],

            'alternate_phone' => [
                'nullable',
                'regex:'.\App\Support\Formats::PHONE,
            ],

            'address' => [
                'nullable',
                'string',
            ],

            'notes' => [
                'nullable',
                'string',
            ],

            'status' => [
                'sometimes',
                Rule::in([
                    'active',
                    'inactive',
                    'blacklisted',
                ]),
            ],

            'onboarded_at' => [
                'nullable',
                'date',
            ],
        ];
    }
}
