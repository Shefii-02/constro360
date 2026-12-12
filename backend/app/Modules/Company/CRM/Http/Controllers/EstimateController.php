<?php

namespace App\Modules\Company\CRM\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\CRM\Models\Estimate;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EstimateController extends Controller
{
    public function forBoq(int $boqId)
    {
        return response()->json(Estimate::where('boq_id', $boqId)->orderByDesc('version')->get());
    }

    public function show(Estimate $estimate)
    {
        return response()->json($estimate->load('items'));
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $data['boq_id'] = $request->integer('boq_id');
        $data['version'] = (Estimate::where('boq_id', $data['boq_id'])->max('version') ?? 0) + 1;
        $data['estimate_number'] = 'EST-' . str_pad((string) (Estimate::withTrashed()->max('id') + 1), 5, '0', STR_PAD_LEFT);
        $data['created_by'] = $request->user()?->id;

        $estimate = Estimate::create($data);

        return response()->json($estimate, 201);
    }

    /**
     * Creates a new version of an existing estimate — copies its cost
     * fields and line items forward as the starting point for a revision,
     * rather than editing an already-sent estimate in place. New version
     * always starts in 'draft'.
     */
    public function createNewVersion(Estimate $estimate)
    {
        return DB::transaction(function () use ($estimate) {
            $next = $estimate->replicate(['estimate_number', 'version', 'status', 'created_at', 'updated_at']);
            $next->version = (Estimate::where('boq_id', $estimate->boq_id)->max('version') ?? 0) + 1;
            $next->estimate_number = 'EST-' . str_pad((string) (Estimate::withTrashed()->max('id') + 1), 5, '0', STR_PAD_LEFT);
            $next->status = 'draft';
            $next->save();

            foreach ($estimate->items as $item) {
                $next->items()->create($item->only([
                    'boq_item_id', 'material_rate', 'material_amount', 'labour_rate', 'labour_amount',
                    'equipment_rate', 'equipment_amount', 'subcontractor_amount', 'other_amount',
                    'total_cost', 'remarks',
                ]));
            }

            return response()->json($next->load('items'), 201);
        });
    }

    public function update(Request $request, Estimate $estimate)
    {
        $estimate->update($this->validated($request, true));

        return response()->json($estimate->load('items'));
    }

    public function destroy(Estimate $estimate)
    {
        $estimate->delete();

        return response()->json(null, 204);
    }

    private function validated(Request $request, bool $partial = false): array
    {
        return $request->validate([
            'status' => [$partial ? 'sometimes' : 'nullable', 'in:draft,approved,cancelled'],
            'material_cost' => ['nullable', 'numeric'],
            'labour_cost' => ['nullable', 'numeric'],
            'equipment_cost' => ['nullable', 'numeric'],
            'subcontractor_cost' => ['nullable', 'numeric'],
            'other_cost' => ['nullable', 'numeric'],
            'overhead_amount' => ['nullable', 'numeric'],
            'contingency_amount' => ['nullable', 'numeric'],
            'profit_amount' => ['nullable', 'numeric'],
            'total_cost' => ['nullable', 'numeric'],
            'selling_price' => ['nullable', 'numeric'],
            'notes' => ['nullable', 'string'],
        ]);
    }
}
