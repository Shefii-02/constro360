<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class AssignTeamMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'role_in_project' => ['nullable', 'string', 'max:100'],
        ];
    }
}
