<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreProposalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'lead_id' => ['required', 'integer', 'exists:leads,id'],
            'boq_id' => ['nullable', 'integer', 'exists:boqs,id'],
            'scope_of_work' => ['nullable', 'string'],
            'commercial_summary' => ['nullable', 'array'],
        ];
    }
}
