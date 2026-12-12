<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreProposalApprovalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'approver_type' => ['required', 'in:internal_user,client_contact'],
            'approver_id' => ['nullable', 'integer'],
            'status' => ['required', 'in:approved,rejected'],
            'signature_url' => ['nullable', 'string', 'max:500'],
        ];
    }
}
