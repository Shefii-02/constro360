<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreQuotationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'vendor_id' => ['required', 'integer', 'exists:vendors,id'],
            'total_amount' => ['required', 'numeric', 'min:0'],
        ];
    }
}
