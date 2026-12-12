<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreSiteMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'related_type' => ['required', 'in:progress_update,dpr,task'],
            'related_id' => ['required', 'integer'],
            'file_url' => ['required', 'string', 'max:500'],
            'type' => ['required', 'in:photo,video'],
        ];
    }
}
