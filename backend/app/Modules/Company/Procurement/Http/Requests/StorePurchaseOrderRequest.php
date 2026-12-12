<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StorePurchaseOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'requisition_id' => ['required', 'integer', 'exists:purchase_requisitions,id'],
            'vendor_id' => ['required', 'integer', 'exists:vendors,id'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.material_id' => ['required', 'integer', 'exists:material_master,id'],
            'items.*.quantity' => ['required', 'numeric', 'min:0.001'],
            'items.*.rate' => ['required', 'numeric', 'min:0'],
        ];
    }
}
