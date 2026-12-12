<?php

declare(strict_types=1);

namespace App\Modules\Company\Platform\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreIntegrationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'type' => ['required', 'in:whatsapp,email,api,tally'],
            'config' => ['required', 'array'],
        ];
    }
}
