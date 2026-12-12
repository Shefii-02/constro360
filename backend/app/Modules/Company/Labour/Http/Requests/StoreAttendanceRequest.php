<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreAttendanceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'labourer_ids' => ['required', 'array', 'min:1'],
            'labourer_ids.*' => ['integer', 'exists:labourers,id'],
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'date' => ['required', 'date', 'before_or_equal:today'],
            'shift_id' => ['nullable', 'integer', 'exists:shifts,id'],
            'status' => ['required', 'in:present,absent,half_day'],
        ];
    }
}
