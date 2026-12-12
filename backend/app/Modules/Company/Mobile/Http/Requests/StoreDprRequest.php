<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreDprRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'report_date' => ['required', 'date', 'before_or_equal:today'],
            'weather' => ['nullable', 'string', 'max:100'],
            'temperature_c' => ['nullable', 'numeric', 'between:-20,60'],
            'labour_count' => ['nullable', 'integer', 'min:0'],
            'progress_summary' => ['nullable', 'string'],
            'issues_summary' => ['nullable', 'string'],
            'next_day_plan' => ['nullable', 'string'],
            'materials' => ['nullable', 'array', 'max:50'],
            'materials.*.material_id' => ['nullable', 'integer', 'exists:material_master,id'],
            'materials.*.name' => ['required_with:materials', 'string', 'max:150'],
            'materials.*.quantity' => ['required_with:materials', 'numeric', 'gt:0'],
            'materials.*.unit' => ['nullable', 'string', 'max:30'],
            'hindrances' => ['nullable', 'array', 'max:20'],
            'hindrances.*.type' => ['required_with:hindrances', 'in:' . implode(',', \App\Modules\Company\Mobile\Models\DprHindrance::TYPES)],
            'hindrances.*.description' => ['required_with:hindrances', 'string', 'max:1000'],
            'hindrances.*.hours_lost' => ['nullable', 'numeric', 'between:0,24'],
        ];
    }
}
