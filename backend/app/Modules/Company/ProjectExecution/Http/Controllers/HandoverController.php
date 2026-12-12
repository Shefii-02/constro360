<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ProjectExecution\Models\HandoverChecklist;
use App\Modules\Company\ProjectExecution\Models\HandoverItem;
use App\Modules\Company\ProjectExecution\Models\Project;
use App\Modules\Company\ProjectExecution\Models\Snag;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class HandoverController extends Controller
{
    public function index(Project $project): JsonResponse
    {
        $lists = HandoverChecklist::query()->where('project_id', $project->id)->withCount(['items', 'items as done_count' => fn ($q) => $q->where('is_done', true)])->latest('id')->get();

        return response()->json(['data' => $lists->map(fn ($l) => $this->summary($l)), 'open_snags' => $this->openSnags($project->id)]);
    }

    public function store(Request $request, Project $project): JsonResponse
    {
        $d = $request->validate([
            'name' => ['required', 'string', 'max:200'],
            'use_template' => ['nullable', 'boolean'],
        ]);

        $list = DB::transaction(function () use ($d, $project, $request) {
            $list = HandoverChecklist::create(['project_id' => $project->id, 'name' => $d['name'], 'created_by' => $request->user()->id]);
            if ($request->boolean('use_template', true)) {
                $seq = 0;
                foreach (HandoverChecklist::STANDARD_ITEMS as $section => $titles) {
                    foreach ($titles as $title) {
                        HandoverItem::create(['checklist_id' => $list->id, 'section' => $section, 'title' => $title, 'sequence' => ++$seq]);
                    }
                }
            }

            return $list;
        });

        return response()->json(['data' => $this->detail($list)], 201);
    }

    public function show(HandoverChecklist $handover): JsonResponse
    {
        return response()->json(['data' => $this->detail($handover)]);
    }

    public function destroy(HandoverChecklist $handover): JsonResponse
    {
        if ($handover->status === 'signed_off') {
            throw ValidationException::withMessages(['handover' => 'A signed-off checklist is a record and cannot be deleted.']);
        }
        $handover->delete();

        return response()->json(null, 204);
    }

    public function storeItem(Request $request, HandoverChecklist $handover): JsonResponse
    {
        $this->assertOpen($handover);
        $d = $request->validate(['section' => ['required', 'string', 'max:100'], 'title' => ['required', 'string', 'max:250']]);
        HandoverItem::create($d + ['checklist_id' => $handover->id, 'sequence' => (int) $handover->items()->max('sequence') + 1]);

        return response()->json(['data' => $this->detail($handover)], 201);
    }

    public function updateItem(Request $request, HandoverItem $item): JsonResponse
    {
        $handover = HandoverChecklist::findOrFail($item->checklist_id);
        $this->assertOpen($handover);
        $d = $request->validate([
            'is_done' => ['sometimes', 'boolean'],
            'remarks' => ['sometimes', 'nullable', 'string', 'max:500'],
            'title' => ['sometimes', 'required', 'string', 'max:250'],
        ]);
        if (array_key_exists('is_done', $d)) {
            $d['done_by'] = $d['is_done'] ? $request->user()->id : null;
            $d['done_at'] = $d['is_done'] ? now() : null;
        }
        $item->update($d);

        return response()->json(['data' => $this->detail($handover)]);
    }

    public function destroyItem(HandoverItem $item): JsonResponse
    {
        $handover = HandoverChecklist::findOrFail($item->checklist_id);
        $this->assertOpen($handover);
        $item->delete();

        return response()->json(['data' => $this->detail($handover)]);
    }

    /** Sign-off is the point of no return: every item ticked and every snag closed first. */
    public function signOff(Request $request, HandoverChecklist $handover): JsonResponse
    {
        $this->assertOpen($handover);
        $d = $request->validate(['signed_off_by_name' => ['required', 'string', 'max:150'], 'remarks' => ['nullable', 'string', 'max:2000']]);

        $pending = $handover->items()->where('is_done', false)->count();
        $openSnags = $this->openSnags($handover->project_id);
        $problems = [];
        if ($pending) {
            $problems[] = "{$pending} checklist item".($pending > 1 ? 's are' : ' is').' not done';
        }
        if ($openSnags) {
            $problems[] = "{$openSnags} snag".($openSnags > 1 ? 's are' : ' is').' still not closed';
        }
        if ($problems) {
            throw ValidationException::withMessages(['signed_off_by_name' => 'Cannot sign off: '.implode(' and ', $problems).'.']);
        }

        $handover->update($d + ['status' => 'signed_off', 'signed_off_by' => $request->user()->id, 'signed_off_at' => now()]);

        return response()->json(['data' => $this->detail($handover->fresh())]);
    }

    private function assertOpen(HandoverChecklist $h): void
    {
        if ($h->status === 'signed_off') {
            throw ValidationException::withMessages(['handover' => 'This checklist is signed off and can no longer be changed.']);
        }
    }

    private function openSnags(int $projectId): int
    {
        return Snag::where('project_id', $projectId)->where('status', '!=', 'closed')->count();
    }

    private function summary(HandoverChecklist $l): array
    {
        return [
            'id' => $l->id,
            'project_id' => $l->project_id,
            'name' => $l->name,
            'status' => $l->status,
            'items_count' => (int) ($l->items_count ?? 0),
            'done_count' => (int) ($l->done_count ?? 0),
            'signed_off_by_name' => $l->signed_off_by_name,
            'signed_off_at' => $l->signed_off_at?->toIso8601String(),
            'created_at' => $l->created_at?->toIso8601String(),
        ];
    }

    private function detail(HandoverChecklist $l): array
    {
        $l->loadCount(['items', 'items as done_count' => fn ($q) => $q->where('is_done', true)]);

        return $this->summary($l) + [
            'remarks' => $l->remarks,
            'open_snags' => $this->openSnags($l->project_id),
            'items' => $l->items()->get()->map(fn ($i) => [
                'id' => $i->id, 'section' => $i->section, 'title' => $i->title, 'is_done' => $i->is_done,
                'done_at' => $i->done_at?->toIso8601String(), 'remarks' => $i->remarks,
            ])->values(),
        ];
    }
}
