<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class StoreLabourTypeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $labourTypeId =
            $this->route('labour_type')?->id;

        return [
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('labour_types', 'code')
                    ->ignore($labourTypeId),
            ],

            'name' => [
                'required',
                'string',
                'max:150',
            ],

            'category' => [
                'nullable',
                'string',
                'max:100',
            ],

            'unit' => [
                'required',
                'string',
                'max:30',
            ],

            'description' => [
                'nullable',
                'string',
            ],

            'status' => [
                'required',
                Rule::in([
                    'active',
                    'inactive',
                ]),
            ],
        ];
    }
}
