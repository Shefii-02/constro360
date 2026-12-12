<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Equipment\Models\EquipmentRate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Flat CRUD for /api/company/equipment/equipment-rates, as used by the
 * Equipment Rates page (the per-asset /{equipment}/rates routes stay as is).
 */
final class EquipmentRateCrudController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // Statuses depend on today's date, so refresh them for the machines being listed.
        EquipmentRate::query()->when($request->query('equipment_id'), fn ($q, $id) => $q->where('equipment_id', $id))->distinct()->pluck('equipment_id')->each(fn ($id) => EquipmentRate::refreshStatuses((int) $id));

        $rates = EquipmentRate::query()
            ->when($request->query('equipment_id'), fn ($q, $id) => $q->where('equipment_id', $id))
            ->when($request->query('status'), fn ($q, $s) => $q->where('status', $s))
            ->orderByDesc('effective_from')
            ->paginate((int) $request->query('per_page', 20));

        return response()->json([
            'data' => $rates->items(),
            'meta' => [
                'current_page' => $rates->currentPage(),
                'last_page' => $rates->lastPage(),
                'per_page' => $rates->perPage(),
                'total' => $rates->total(),
            ],
        ]);
    }

    public function show(EquipmentRate $equipmentRate): JsonResponse
    {
        return response()->json(['data' => $equipmentRate]);
    }

    public function store(Request $request): JsonResponse
    {
        $rate = EquipmentRate::create($this->validated($request, true) + ['status' => 'scheduled']);
        EquipmentRate::refreshStatuses((int) $rate->equipment_id);

        return response()->json(['data' => $rate->fresh()], 201);
    }

    public function update(Request $request, EquipmentRate $equipmentRate): JsonResponse
    {
        $before = (int) $equipmentRate->equipment_id;
        $equipmentRate->update(array_diff_key($this->validated($request, false, $equipmentRate), ['status' => 1]));
        EquipmentRate::refreshStatuses($before);
        EquipmentRate::refreshStatuses((int) $equipmentRate->equipment_id);

        return response()->json(['data' => $equipmentRate->refresh()]);
    }

    public function destroy(EquipmentRate $equipmentRate): JsonResponse
    {
        $equipmentId = (int) $equipmentRate->equipment_id;
        $equipmentRate->delete();
        EquipmentRate::refreshStatuses($equipmentId);

        return response()->json(null, 204);
    }

    private function validated(Request $request, bool $creating, ?EquipmentRate $existing = null): array
    {
        $req = $creating ? 'required' : 'sometimes';
        $equipmentId = $request->input('equipment_id', $existing?->equipment_id);

        return $request->validate([
            'equipment_id' => [$req, 'integer', 'exists:equipment_assets,id'],
            'rate' => [$req, 'numeric', 'min:0'],
            // One rate per machine per day: a second rate on the same date would make the price ambiguous.
            'effective_from' => [$req, 'date', Rule::unique('equipment_rates', 'effective_from')->where('equipment_id', $equipmentId)->ignore($existing?->id)],
            'effective_to' => ['nullable', 'date', 'after_or_equal:effective_from'],
            'source' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
        ]);
    }
}
