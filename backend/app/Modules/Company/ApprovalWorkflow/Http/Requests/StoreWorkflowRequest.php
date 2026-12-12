<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreWorkflowRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'module_name' => ['required', 'string', 'max:50'],
            'name' => ['required', 'string', 'max:150'],
            'levels' => ['required', 'array', 'min:1'],
            'levels.*.sequence' => ['required', 'integer', 'min:1'],
            'levels.*.approver_role_id' => ['required', 'integer', 'exists:roles,id'],
            'levels.*.escalation_hours' => ['nullable', 'integer', 'min:1'],
        ];
    }
}
