<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class SignDocumentApprovalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['signature_url' => ['required', 'string', 'max:500']];
    }
}
