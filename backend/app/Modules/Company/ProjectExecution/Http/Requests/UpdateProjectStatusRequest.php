<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class UpdateProjectStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['status' => ['required', 'in:active,on_hold,completed,cancelled']];
    }
}
