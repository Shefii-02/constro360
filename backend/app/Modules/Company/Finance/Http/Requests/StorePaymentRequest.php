<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StorePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'amount' => ['required', 'numeric', 'min:0.01'],
            'received_date' => ['required', 'date'],
            'mode' => ['required', 'in:cash,cheque,bank_transfer,upi,other'],
            'reference_no' => ['nullable', 'string', 'max:100'],
        ];
    }
}
