<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreIncidentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'type' => ['required', 'in:accident,near_miss,unsafe_act,unsafe_condition,property_damage,environmental'],
            'severity' => ['required', 'in:low,medium,high,critical'],
            'occurred_at' => ['required', 'date', 'before_or_equal:now'],
            'location' => ['nullable', 'string', 'max:200'],
            'description' => ['required', 'string', 'max:5000'],
            'injured_count' => ['nullable', 'integer', 'min:0'],
            'lost_time' => ['nullable', 'boolean'],
        ];
    }
}
