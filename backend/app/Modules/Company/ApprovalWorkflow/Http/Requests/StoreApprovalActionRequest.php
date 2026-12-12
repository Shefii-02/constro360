<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreApprovalActionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'action' => ['required', 'in:approved,rejected,escalated'],
            'remarks' => ['nullable', 'string', 'max:1000'],
            'channel' => ['nullable', 'in:app,mobile,email'],
        ];
    }
}
