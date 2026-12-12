<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Inspection checklist templates (reusable item lists with mandatory / critical flags). */
final class ChecklistController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $items = DB::table('checklist_template_items')->whereNull('deleted_at')->orderBy('sequence')->get()->groupBy('checklist_id');
        $used = DB::table('inspections')->whereNull('deleted_at')->groupBy('checklist_id')->selectRaw('checklist_id, COUNT(*) c')->pluck('c', 'checklist_id');

        return response()->json(['data' => DB::table('checklists')->whereNull('deleted_at')
            ->when($request->query('type'), fn ($q, $v) => $q->where('type', $v))
            ->when($request->boolean('active_only'), fn ($q) => $q->where('is_active', true))
            ->orderBy('name')->get()->map(fn ($c) => (array) $c + ['item_count' => ($items[$c->id] ?? collect())->count(), 'used_count' => (int) ($used[$c->id] ?? 0),
                'items' => $request->boolean('with_items') || $request->query('id') ? ($items[$c->id] ?? collect())->values() : null])->values()]);
    }

    public function show(int $id): JsonResponse
    {
        $c = DB::table('checklists')->whereNull('deleted_at')->find($id) ?? abort(404);

        return response()->json(['data' => (array) $c + ['items' => DB::table('checklist_template_items')->whereNull('deleted_at')->where('checklist_id', $id)->orderBy('sequence')->get()]]);
    }

    public function store(Request $request): JsonResponse
    {
        return response()->json(['data' => ['id' => $this->save($request, null)]], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        DB::table('checklists')->whereNull('deleted_at')->find($id) ?? abort(404);
        $this->save($request, $id);

        return response()->json(['data' => ['id' => $id]]);
    }

    public function destroy(int $id): JsonResponse
    {
        DB::table('checklists')->where('id', $id)->update(['deleted_at' => now(), 'is_active' => false]);

        return response()->json(['message' => 'Template deleted. Past inspections keep their results.']);
    }

    private function save(Request $request, ?int $id): int
    {
        $d = $request->validate([
            'name' => 'required|string|max:150', 'type' => 'required|in:material,work,site_audit', 'category' => 'nullable|string|max:60', 'description' => 'nullable|string|max:500', 'is_active' => 'sometimes|boolean',
            'items' => 'required|array|min:1|max:100', 'items.*.text' => 'required|string|max:500', 'items.*.is_mandatory' => 'sometimes|boolean', 'items.*.is_critical' => 'sometimes|boolean',
        ]);

        return DB::transaction(function () use ($d, $id) {
            $row = ['name' => $d['name'], 'type' => $d['type'], 'category' => $d['category'] ?? 'general', 'description' => $d['description'] ?? null, 'is_active' => $d['is_active'] ?? true, 'updated_at' => now()];
            if ($id) {
                DB::table('checklists')->where('id', $id)->update($row + ['version' => DB::raw('version + 1')]);
                DB::table('checklist_template_items')->where('checklist_id', $id)->whereNull('deleted_at')->update(['deleted_at' => now()]);
            } else {
                $id = DB::table('checklists')->insertGetId($row + ['version' => 1, 'created_at' => now()]);
            }
            foreach ($d['items'] as $i => $it) {
                DB::table('checklist_template_items')->insert(['checklist_id' => $id, 'sequence' => $i + 1, 'text' => $it['text'], 'is_mandatory' => ! empty($it['is_mandatory']) || ! empty($it['is_critical']), 'is_critical' => ! empty($it['is_critical']), 'created_at' => now(), 'updated_at' => now()]);
            }

            return $id;
        });
    }
}
