<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreDailyOutputRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'labourer_id' => ['required', 'integer', 'exists:labourers,id'],
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'date' => ['required', 'date'],
            'task_id' => ['nullable', 'integer', 'exists:tasks,id'],
            'output_qty' => ['required', 'numeric', 'min:0'],
            'unit' => ['nullable', 'string', 'max:20'],
        ];
    }
}
