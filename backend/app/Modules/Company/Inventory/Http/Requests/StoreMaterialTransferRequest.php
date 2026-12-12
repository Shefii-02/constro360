<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreMaterialTransferRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'from_project_id' => ['required', 'integer', 'exists:projects,id', 'different:to_project_id'],
            'to_project_id' => ['required', 'integer', 'exists:projects,id'],
            'material_id' => ['required', 'integer', 'exists:material_master,id'],
            'quantity' => ['required', 'numeric', 'min:0.001'],
            'transfer_date' => ['required', 'date'],
        ];
    }
}
