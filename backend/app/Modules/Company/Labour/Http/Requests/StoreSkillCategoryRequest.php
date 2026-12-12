<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreSkillCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'job_type' => [
                'required',
                'string',
                \Illuminate\Validation\Rule::in(\App\Modules\Company\Labour\Models\SkillCategory::JOB_TYPES),
            ],

            'name' => [
                'required',
                'string',
                'max:150',
            ],
        ];
    }
}
