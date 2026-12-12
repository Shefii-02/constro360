<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Http\Requests;

use App\Modules\Company\Estimation\Models\BoqItem;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** One BOQ line. The same rules are reused for lines nested inside a BOQ create. */
final class StoreBoqItemRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public static function lineRules(string $prefix = '', bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';

        return [
            $prefix.'boq_item_master_id' => ['nullable', 'integer', 'exists:boq_item_masters,id'],
            $prefix.'item_code' => ['nullable', 'string', 'max:30'],
            $prefix.'description' => $partial ? ['sometimes', 'string', 'max:500'] : ['required_without:'.$prefix.'boq_item_master_id', 'nullable', 'string', 'max:500'],
            $prefix.'category' => [$req, Rule::in(BoqItem::CATEGORIES)],
            $prefix.'unit' => $partial ? ['sometimes', 'string', 'max:20'] : ['required_without:'.$prefix.'boq_item_master_id', 'nullable', 'string', 'max:20'],
            $prefix.'quantity' => [$req, 'numeric', 'min:0.001'],
            // A line with no price would silently under-count the BOQ, so zero is not allowed.
            $prefix.'rate' => [$req, 'numeric', 'gt:0'],
            $prefix.'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function rules(): array
    {
        return self::lineRules('', $this->isMethod('PUT') || $this->isMethod('PATCH'));
    }
}
