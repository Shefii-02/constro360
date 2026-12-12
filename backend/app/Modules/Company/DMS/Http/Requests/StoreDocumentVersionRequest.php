<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreDocumentVersionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['file_url' => ['required', 'string', 'max:500']];
    }
}
