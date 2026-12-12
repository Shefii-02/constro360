<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class CompleteInspectionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'items' => ['required', 'array', 'min:1'],
            'items.*.checklist_id' => ['nullable', 'integer', 'exists:checklists,id'],
            'items.*.item_text' => ['required', 'string', 'max:500'],
            'items.*.result' => ['required', 'in:pass,fail,na'],
            'items.*.remarks' => ['nullable', 'string'],
        ];
    }
}
