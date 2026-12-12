<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreMilestoneRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:200'],
            'target_date' => ['required', 'date'],
        ];
    }
}
