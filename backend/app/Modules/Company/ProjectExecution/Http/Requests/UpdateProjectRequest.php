<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Editable project details. Status moves through PATCH /{project}/status (it has
 * transition rules) and the client cannot change once the project exists, since
 * invoices and proposals are tied to it.
 */
final class UpdateProjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        // `total_budget` is accepted as an alias for `budget`.
        if (! $this->has('budget') && is_numeric($this->input('total_budget'))) {
            $this->merge(['budget' => $this->input('total_budget')]);
        }
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:200'],
            'site_address' => ['sometimes', 'nullable', 'string'],
            'start_date' => ['sometimes', 'nullable', 'date'],
            'end_date' => ['sometimes', 'nullable', 'date', 'after_or_equal:start_date'],
            'budget_id' => ['sometimes', 'nullable', 'integer', 'exists:budgets,id'],
            'project_manager_id' => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
            'contract_value' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'budget' => ['sometimes', 'nullable', 'numeric', 'min:0'],
        ];
    }
}
