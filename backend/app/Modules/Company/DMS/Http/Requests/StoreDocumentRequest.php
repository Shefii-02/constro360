<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'category' => ['required', 'in:drawing,boq,spec,contract'],
            'title' => ['required', 'string', 'max:200'],
            'file_url' => ['required', 'string', 'max:500'],
        ];
    }
}
