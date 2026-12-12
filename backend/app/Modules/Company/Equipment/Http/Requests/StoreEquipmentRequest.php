<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class StoreEquipmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => [
                'required',
                'string',
                'max:150',
            ],

            'category' => [
                'nullable',
                'integer',
            ],

            'ownership_type' => [
                'required',
                Rule::in(['owned', 'rented', 'leased']),
            ],

            'status' => [
                'nullable',
                Rule::in(['available', 'in_use', 'maintenance', 'retired']),
            ],

            'fuel_type' => [
                'nullable',
                Rule::in(['diesel', 'petrol', 'electric', 'none']),
            ],

            'meter_unit' => [
                'nullable',
                Rule::in(['hours', 'km']),
            ],

            'unit' => [
                'nullable',
            ],

            'description' => [
                'nullable',
            ],
        ];
    }
}
