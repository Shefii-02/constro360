<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreBoqRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['nullable', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:2000'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'lead_id' => ['nullable', 'integer', 'exists:leads,id'],
            'items' => ['nullable', 'array'],
            ...\App\Modules\Company\Estimation\Http\Requests\StoreBoqItemRequest::lineRules('items.*.'),
        ];
    }
}
