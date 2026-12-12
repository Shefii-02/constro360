<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreGrnRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'po_id' => ['required', 'integer', 'exists:purchase_orders,id'],
            'received_date' => ['nullable', 'date', 'before_or_equal:today'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.po_item_id' => ['required', 'integer', 'exists:po_items,id'],
            'items.*.received_qty' => ['required', 'numeric', 'min:0', 'max:9999999'],
            'items.*.accepted_qty' => ['nullable', 'numeric', 'min:0'],
            'items.*.rejected_qty' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}
