<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreProjectRequest extends FormRequest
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
            'client_id' => ['required', 'integer', 'exists:clients,id'],
            'proposal_id' => ['nullable', 'integer', 'exists:proposals,id'],
            'name' => ['required', 'string', 'max:200'],
            'site_address' => ['nullable', 'string'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'budget_id' => ['nullable', 'integer', 'exists:budgets,id'],
            'project_manager_id' => ['nullable', 'integer', 'exists:users,id'],
            'status' => ['nullable', 'in:planning,active,on_hold,completed,cancelled'],
            'contract_value' => ['nullable', 'numeric', 'min:0'],
            'budget' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}
