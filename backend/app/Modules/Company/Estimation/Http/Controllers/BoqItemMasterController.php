<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\BoqItemMaster;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * BOQ item master CRUD for the Estimation screens. Mirrors the shape the
 * frontend expects: `{ data: [...], meta }` lists and `status` as
 * 'active' | 'inactive' (the column itself is a boolean).
 */
final class BoqItemMasterController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $p = BoqItemMaster::query()
            ->when($request->boolean('with_trashed'), fn ($q) => $q->withTrashed())
            ->when($request->query('search'), fn ($q, $s) => $q->where(fn ($w) => $w
                ->where('code', 'like', "%{$s}%")->orWhere('name', 'like', "%{$s}%")->orWhere('category', 'like', "%{$s}%")))
            ->when($request->query('category'), fn ($q, $c) => $q->where('category', $c))
            ->when($request->query('status'), fn ($q, $s) => $q->where('status', $this->toBool($s)))
            ->orderBy('code')
            ->paginate((int) $request->query('per_page', 20));

        return response()->json([
            'data' => $p->getCollection()->map(fn ($i) => $this->present($i))->values(),
            'meta' => [
                'current_page' => $p->currentPage(), 'last_page' => $p->lastPage(),
                'per_page' => $p->perPage(), 'total' => $p->total(),
            ],
        ]);
    }

    /** Distinct categories for filter dropdowns. */
    public function categories(): JsonResponse
    {
        return response()->json(['data' => BoqItemMaster::query()->whereNotNull('category')->distinct()->orderBy('category')->pluck('category')]);
    }

    public function show(int $id): JsonResponse
    {
        return response()->json(['data' => $this->present(BoqItemMaster::withTrashed()->findOrFail($id))]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $item = BoqItemMaster::create($data);

        return response()->json(['message' => 'BOQ item created.', 'data' => $this->present($item)], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $item = BoqItemMaster::withTrashed()->findOrFail($id);
        $item->update($this->validated($request, $item));

        return response()->json(['message' => 'BOQ item updated.', 'data' => $this->present($item->fresh())]);
    }

    public function destroy(int $id): JsonResponse
    {
        BoqItemMaster::findOrFail($id)->delete();

        return response()->json(['message' => 'BOQ item deleted.']);
    }

    public function restore(int $id): JsonResponse
    {
        $item = BoqItemMaster::onlyTrashed()->findOrFail($id);
        $item->restore();

        return response()->json(['data' => $this->present($item->fresh())]);
    }

    private function validated(Request $request, ?BoqItemMaster $existing = null): array
    {
        $req = $existing ? 'sometimes' : 'required';
        $data = $request->validate([
            'code' => [$req, 'string', 'max:50', Rule::unique('boq_item_masters', 'code')->ignore($existing?->id)],
            'name' => [$req, 'string', 'max:255'],
            'category' => [$existing ? 'sometimes' : 'required', 'nullable', 'string', 'max:100'],
            'default_rate' => ['nullable', 'numeric', 'min:0'],
            'description' => ['nullable', 'string'],
            'unit' => [$req, 'string', 'max:30'],
            'default_specification' => ['nullable', 'string'],
            'status' => ['sometimes', Rule::in(['active', 'inactive', true, false, 1, 0, '1', '0'])],
        ]);
        if (array_key_exists('status', $data)) {
            $data['status'] = $this->toBool($data['status']);
        }

        return $data;
    }

    private function toBool(mixed $v): bool
    {
        return in_array($v, ['active', true, 1, '1', 'true'], true);
    }

    private function present(BoqItemMaster $i): array
    {
        return [
            'id' => $i->id, 'code' => $i->code, 'name' => $i->name, 'category' => $i->category,
            'description' => $i->description, 'unit' => $i->unit, 'default_rate' => $i->default_rate !== null ? (float) $i->default_rate : null, 'default_specification' => $i->default_specification,
            'status' => $i->status ? 'active' : 'inactive',
            'created_at' => $i->created_at, 'updated_at' => $i->updated_at, 'deleted_at' => $i->deleted_at,
        ];
    }
}
