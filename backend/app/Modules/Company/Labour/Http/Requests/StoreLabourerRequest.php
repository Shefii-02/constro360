<?php

namespace App\Modules\Company\Labour\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLabourerRequest extends FormRequest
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
                'max:255',
            ],

            'phone' => [
                'required',
                'regex:'.\App\Support\Formats::PHONE,
            ],

            'skill_category_id' => [
                'required',
                'integer',
                'exists:skill_categories,id',
            ],

            'id_proof_no' => [
                'nullable',
                'string',
                'max:100',
            ],

            'join_date' => [
                'required',
                'date',
            ],

            'status' => [
                'nullable',
                Rule::in([
                    'active',
                    'inactive',
                ]),
            ],

            'sub_skill_ids' => [
                'nullable',
                'array',
            ],

            'sub_skill_ids.*' => [
                'integer',
                'distinct',
                'exists:skill_categories,id',
            ],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $primary = (int) $this->input('skill_category_id');

            $subSkills = array_map(
                'intval',
                $this->input('sub_skill_ids', [])
            );

            if (in_array($primary, $subSkills, true)) {
                $validator->errors()->add(
                    'sub_skill_ids',
                    'Primary skill cannot also be selected as a sub skill.'
                );
            }
        });
    }
}
