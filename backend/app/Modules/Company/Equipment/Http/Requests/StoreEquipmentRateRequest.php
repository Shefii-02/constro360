<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreEquipmentRateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'rate' => [
                'required',
                'numeric',
                'min:0',
            ],

            'effective_from' => [
                'required',
                'date',
                \Illuminate\Validation\Rule::unique('equipment_rates', 'effective_from')->where('equipment_id', (int) $this->route('equipment')),
            ],
        ];
    }
}
