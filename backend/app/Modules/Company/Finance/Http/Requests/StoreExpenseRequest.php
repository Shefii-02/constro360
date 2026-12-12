<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'cost_center_id' => ['nullable', 'integer', 'exists:cost_centers,id'],
            'category' => ['required', 'in:'.implode(',', \App\Modules\Company\Finance\Models\BudgetLine::CATEGORIES)],
            'description' => ['nullable', 'string', 'max:500'],
            'vendor_name' => ['nullable', 'string', 'max:150'],
            'bill_no' => ['nullable', 'string', 'max:60'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'payment_mode' => ['nullable', 'in:cash,bank_transfer,upi,cheque,card,petty_cash'],
            'expense_date' => ['required', 'date', 'before_or_equal:today'],
        ];
    }
}
