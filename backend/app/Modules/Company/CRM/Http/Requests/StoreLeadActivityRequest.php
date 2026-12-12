<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreLeadActivityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'type' => ['required', 'in:call,meeting,followup,reminder,email'],
            'scheduled_at' => ['required', 'date'],
            'location' => ['nullable', 'string', 'max:255'],
            'attendees' => ['nullable', 'string'],
            'outcome' => ['nullable', 'in:connected,no_answer,rescheduled'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
