<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreApprovalRequestRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'workflow_id' => ['required', 'integer', 'exists:approval_workflows,id'],
            'reference_type' => ['required', 'in:po,expense,pr,proposal'],
            'reference_id' => ['required', 'integer'],
        ];
    }
}
