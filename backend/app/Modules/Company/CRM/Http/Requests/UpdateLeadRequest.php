<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class UpdateLeadStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status' => ['required', 'in:contacted,qualified,proposal_sent,won,lost'],
            'lost_reason' => ['nullable', 'string', 'max:255'],
        ];
    }
}
