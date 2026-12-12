<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreClientRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // On update (PUT) every field is optional so a partial edit never clobbers the rest.
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'name' => [$req, 'string', 'max:150'],
            'type' => [$req, 'in:individual,corporate'],
            'client_type' => ['sometimes', 'nullable', 'in:individual,company'],
            'company_name' => ['sometimes', 'nullable', 'string', 'max:200'],
            'email' => ['sometimes', 'nullable', 'email', 'max:150'],
            'phone' => ['sometimes', 'nullable', 'regex:'.\App\Support\Formats::PHONE],
            'website' => ['sometimes', 'nullable', 'string', 'max:200'],
            'gstin' => ['sometimes', 'nullable', 'regex:'.\App\Support\Formats::GSTIN],
            'pan' => ['sometimes', 'nullable', 'regex:'.\App\Support\Formats::PAN],
            'tax_type' => ['sometimes', 'nullable', 'string', 'max:30'],
            'tax_number' => ['sometimes', 'nullable', 'string', 'max:50'],
            'industry' => ['sometimes', 'nullable', 'string', 'max:100'],
            'source' => ['sometimes', 'nullable', 'string', 'max:255'],
            'notes' => ['sometimes', 'nullable', 'string'],
            'billing_address' => [$req, 'string'],
            'status' => ['sometimes', 'in:active,inactive,blacklisted'],
        ];
    }
}
