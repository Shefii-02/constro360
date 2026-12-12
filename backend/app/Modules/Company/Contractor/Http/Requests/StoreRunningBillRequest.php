<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreRunningBillRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'work_order_id' => ['required', 'integer', 'exists:work_orders,id'],
            'period' => ['nullable', 'string', 'max:30'],
            'amount_claimed' => ['required', 'numeric', 'gt:0'],
        ];
    }
}
