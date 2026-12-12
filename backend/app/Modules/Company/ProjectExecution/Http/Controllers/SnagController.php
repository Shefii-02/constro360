<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Mobile\Models\SiteMedia;
use App\Modules\Company\ProjectExecution\Models\Project;
use App\Modules\Company\ProjectExecution\Models\Snag;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class SnagController extends Controller
{
    public function index(Request $request, Project $project): JsonResponse
    {
        $f = $request->validate([
            'status' => ['nullable', Rule::in(['open', 'in_progress', 'fixed', 'closed', 'active'])],
            'priority' => ['nullable', Rule::in(Snag::PRIORITIES)],
            'category' => ['nullable', Rule::in(Snag::CATEGORIES)],
            'assigned_to' => ['nullable', 'integer'],
            'overdue' => ['nullable', 'boolean'],
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $base = Snag::query()->where('project_id', $project->id);

        $rows = (clone $base)
            ->with(['assignee:id,name', 'raisedBy:id,name'])->withCount('media')
            ->when($f['status'] ?? null, fn ($q, $s) => $s === 'active' ? $q->whereIn('status', ['open', 'in_progress', 'fixed']) : $q->where('status', $s))
            ->when($f['priority'] ?? null, fn ($q, $v) => $q->where('priority', $v))
            ->when($f['category'] ?? null, fn ($q, $v) => $q->where('category', $v))
            ->when($f['assigned_to'] ?? null, fn ($q, $v) => $q->where('assigned_to', $v))
            ->when($request->boolean('overdue'), fn ($q) => $q->where('status', '!=', 'closed')->whereDate('due_date', '<', now()->toDateString()))
            ->when($f['search'] ?? null, fn ($q, $s) => $q->where(fn ($w) => $w->where('title', 'like', "%{$s}%")->orWhere('location', 'like', "%{$s}%")))
            ->orderByRaw("FIELD(priority,'critical','high','medium','low')")->orderByDesc('id')
            ->paginate((int) ($f['per_page'] ?? 20));

        $counts = (clone $base)->select('status', DB::raw('count(*) c'))->groupBy('status')->pluck('c', 'status');

        return response()->json([
            'data' => collect($rows->items())->map(fn (Snag $s) => $this->format($s)),
            'meta' => ['current_page' => $rows->currentPage(), 'last_page' => $rows->lastPage(), 'per_page' => $rows->perPage(), 'total' => $rows->total()],
            'summary' => [
                'open' => (int) ($counts['open'] ?? 0),
                'in_progress' => (int) ($counts['in_progress'] ?? 0),
                'fixed' => (int) ($counts['fixed'] ?? 0),
                'closed' => (int) ($counts['closed'] ?? 0),
                'overdue' => (clone $base)->where('status', '!=', 'closed')->whereDate('due_date', '<', now()->toDateString())->count(),
                'critical_open' => (clone $base)->where('status', '!=', 'closed')->where('priority', 'critical')->count(),
            ],
        ]);
    }

    public function store(Request $request, Project $project): JsonResponse
    {
        $d = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:4000'],
            'location' => ['nullable', 'string', 'max:200'],
            'category' => ['nullable', Rule::in(Snag::CATEGORIES)],
            'priority' => ['nullable', Rule::in(Snag::PRIORITIES)],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'due_date' => ['nullable', 'date', 'after_or_equal:today'],
        ]);

        $snag = DB::transaction(function () use ($d, $project, $request) {
            $seq = (int) Snag::withTrashed()->where('project_id', $project->id)->lockForUpdate()->max('seq') + 1;
            $snag = Snag::create($d + ['project_id' => $project->id, 'seq' => $seq, 'raised_by' => $request->user()->id, 'status' => 'open']);
            $snag->events()->create(['user_id' => $request->user()->id, 'action' => 'raised', 'to_status' => 'open']);

            return $snag;
        });

        return response()->json(['data' => $this->format($snag->load(['assignee:id,name', 'raisedBy:id,name']))], 201);
    }

    public function show(Snag $snag): JsonResponse
    {
        $snag->load(['assignee:id,name', 'raisedBy:id,name', 'events.user:id,name', 'media']);

        return response()->json(['data' => $this->format($snag, true)]);
    }

    public function update(Request $request, Snag $snag): JsonResponse
    {
        $d = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:200'],
            'description' => ['sometimes', 'nullable', 'string', 'max:4000'],
            'location' => ['sometimes', 'nullable', 'string', 'max:200'],
            'category' => ['sometimes', Rule::in(Snag::CATEGORIES)],
            'priority' => ['sometimes', Rule::in(Snag::PRIORITIES)],
            'assigned_to' => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
            'due_date' => ['sometimes', 'nullable', 'date'],
        ]);

        $before = $snag->assigned_to;
        $snag->update($d);
        if (array_key_exists('assigned_to', $d) && $before !== $snag->assigned_to) {
            $snag->events()->create(['user_id' => $request->user()->id, 'action' => 'assigned', 'note' => $snag->assignee?->name ?? 'Unassigned']);
        }

        return response()->json(['data' => $this->format($snag->fresh(['assignee:id,name', 'raisedBy:id,name']))]);
    }

    public function updateStatus(Request $request, Snag $snag): JsonResponse
    {
        $d = $request->validate([
            'status' => ['required', Rule::in(['open', 'in_progress', 'fixed', 'closed'])],
            'note' => ['nullable', 'string', 'max:1000'],
        ]);

        $allowed = Snag::STATUS_FLOW[$snag->status] ?? [];
        if (! in_array($d['status'], $allowed, true)) {
            throw ValidationException::withMessages(['status' => "A {$snag->status} snag cannot move to {$d['status']}."]);
        }
        if ($d['status'] === 'open' && empty($d['note'])) {
            throw ValidationException::withMessages(['note' => 'Say why the snag is being reopened.']);
        }

        $from = $snag->status;
        $update = ['status' => $d['status']];
        if ($d['status'] === 'fixed') {
            $update += ['fixed_at' => now(), 'closed_at' => null, 'closed_by' => null];
        } elseif ($d['status'] === 'closed') {
            $update += ['closed_at' => now(), 'closed_by' => $request->user()->id];
        } elseif ($d['status'] === 'open') {
            $update += ['fixed_at' => null, 'closed_at' => null, 'closed_by' => null];
        }
        $snag->update($update);
        $snag->events()->create(['user_id' => $request->user()->id, 'action' => 'status', 'from_status' => $from, 'to_status' => $d['status'], 'note' => $d['note'] ?? null]);

        return response()->json(['data' => $this->format($snag->fresh(['assignee:id,name', 'raisedBy:id,name', 'events.user:id,name', 'media']), true)]);
    }

    public function comment(Request $request, Snag $snag): JsonResponse
    {
        $d = $request->validate(['note' => ['required', 'string', 'max:1000']]);
        $snag->events()->create(['user_id' => $request->user()->id, 'action' => 'comment', 'note' => $d['note']]);

        return response()->json(['data' => $this->format($snag->fresh(['assignee:id,name', 'raisedBy:id,name', 'events.user:id,name', 'media']), true)], 201);
    }

    public function uploadPhoto(Request $request, Snag $snag): JsonResponse
    {
        $d = $request->validate([
            'file' => ['required', 'file', 'max:10240', 'mimes:jpg,jpeg,png,webp,heic'],
            'phase' => ['nullable', Rule::in(['raised', 'fixed'])],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'accuracy_m' => ['nullable', 'numeric', 'min:0'],
            'caption' => ['nullable', 'string', 'max:255'],
        ]);

        $file = $request->file('file');
        $path = $file->storeAs("site-media/{$snag->project_id}", bin2hex(random_bytes(16)).'.'.strtolower($file->getClientOriginalExtension() ?: 'jpg'));
        $media = SiteMedia::create([
            'project_id' => $snag->project_id,
            'related_type' => 'snag',
            'related_id' => $snag->id,
            'file_path' => $path,
            'type' => 'photo',
            'phase' => $d['phase'] ?? ($snag->status === 'open' ? 'raised' : 'fixed'),
            'mime' => $file->getMimeType(),
            'size_bytes' => $file->getSize(),
            'latitude' => $d['latitude'] ?? null,
            'longitude' => $d['longitude'] ?? null,
            'accuracy_m' => $d['accuracy_m'] ?? null,
            'captured_at' => now(),
            'caption' => $d['caption'] ?? null,
            'uploaded_by' => $request->user()->id,
            'uploaded_at' => now(),
        ]);

        return response()->json(['data' => $this->media($media)], 201);
    }

    public function destroy(Snag $snag): JsonResponse
    {
        $snag->delete();

        return response()->json(null, 204);
    }

    private function media(SiteMedia $m): array
    {
        return [
            'id' => $m->id,
            'phase' => $m->phase,
            'caption' => $m->caption,
            'latitude' => $m->latitude,
            'longitude' => $m->longitude,
            'captured_at' => $m->captured_at?->toIso8601String(),
            'url' => "/api/company/mobile/site-media/{$m->id}/file",
        ];
    }

    private function format(Snag $s, bool $detail = false): array
    {
        $out = [
            'id' => $s->id,
            'project_id' => $s->project_id,
            'code' => $s->code,
            'title' => $s->title,
            'description' => $s->description,
            'location' => $s->location,
            'category' => $s->category,
            'priority' => $s->priority,
            'status' => $s->status,
            'due_date' => $s->due_date?->toDateString(),
            'is_overdue' => $s->status !== 'closed' && $s->due_date && $s->due_date->lt(now()->startOfDay()),
            'assignee' => $s->relationLoaded('assignee') && $s->assignee ? ['id' => $s->assignee->id, 'name' => $s->assignee->name] : null,
            'raised_by' => $s->relationLoaded('raisedBy') && $s->raisedBy ? ['id' => $s->raisedBy->id, 'name' => $s->raisedBy->name] : null,
            'fixed_at' => $s->fixed_at?->toIso8601String(),
            'closed_at' => $s->closed_at?->toIso8601String(),
            'created_at' => $s->created_at?->toIso8601String(),
            'media_count' => $s->media_count ?? null,
        ];
        if ($detail) {
            $out['events'] = $s->events->map(fn ($e) => [
                'id' => $e->id, 'action' => $e->action, 'from_status' => $e->from_status, 'to_status' => $e->to_status,
                'note' => $e->note, 'user' => $e->user?->name, 'created_at' => $e->created_at?->toIso8601String(),
            ])->values();
            $out['media'] = $s->media->map(fn ($m) => $this->media($m))->values();
        }

        return $out;
    }
}
