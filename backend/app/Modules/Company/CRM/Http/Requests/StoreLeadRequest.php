<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreLeadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // gate handled by CheckFeatureAccess middleware on the route
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', 'regex:/^[0-9]{10}$/'],
            'email' => ['nullable', 'email', 'max:150'],
            'source_id' => ['nullable', 'integer', 'exists:lead_sources,id'],
            'campaign_id' => ['nullable', 'integer', 'exists:campaigns,id'],
            'inquiry_type' => ['required', 'in:residential,commercial,industrial,renovation,other'],
            'estimated_value' => ['nullable', 'numeric', 'min:0'],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'assigned_employee_id' => ['nullable', 'integer', 'exists:employees,id', 'prohibits:assigned_to'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
