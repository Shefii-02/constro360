<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\DMS\Support\Dms;
use App\Modules\Company\HR\Support\Hr;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class FolderController extends Controller
{
    /** Flat list (client builds the tree). `project_id` = that project's folders; omitted = company-level folders. */
    public function index(Request $request): JsonResponse
    {
        $pid = $request->integer('project_id') ?: null;
        if ($pid) { Dms::ensureProjectFolders($pid); }
        $rows = DB::table('dms_folders')->whereNull('deleted_at')->when($pid, fn ($q) => $q->where('project_id', $pid), fn ($q) => $request->boolean('all') ? $q : $q->whereNull('project_id'))->orderBy('name')->get();
        $counts = DB::table('documents')->whereNull('deleted_at')->whereNotNull('folder_id')->groupBy('folder_id')->selectRaw('folder_id, COUNT(*) c')->pluck('c', 'folder_id');

        return response()->json(['data' => $rows->map(fn ($f) => (array) $f + ['doc_count' => (int) ($counts[$f->id] ?? 0)])->values(), 'unfiled' => DB::table('documents')->whereNull('deleted_at')->whereNull('folder_id')->when($pid, fn ($q) => $q->where('project_id', $pid), fn ($q) => $q->whereNull('project_id'))->count()]);
    }

    public function store(Request $request): JsonResponse
    {
        $d = $request->validate(['name' => 'required|string|max:120', 'parent_id' => 'nullable|exists:dms_folders,id', 'project_id' => 'nullable|exists:projects,id']);
        $parent = ! empty($d['parent_id']) ? DB::table('dms_folders')->find($d['parent_id']) : null;
        $pid = $parent->project_id ?? ($d['project_id'] ?? null);
        $this->guardUnique($d['name'], $d['parent_id'] ?? null, $pid, null);
        $id = DB::table('dms_folders')->insertGetId(['name' => trim($d['name']), 'parent_id' => $d['parent_id'] ?? null, 'project_id' => $pid, 'kind' => $parent->kind ?? 'general', 'created_by' => $request->user()->id, 'created_at' => now(), 'updated_at' => now()]);

        return response()->json(['data' => DB::table('dms_folders')->find($id)], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $f = DB::table('dms_folders')->whereNull('deleted_at')->find($id) ?? abort(404);
        $d = $request->validate(['name' => 'sometimes|string|max:120', 'parent_id' => 'nullable|exists:dms_folders,id']);
        if (array_key_exists('parent_id', $d)) {
            $p = $d['parent_id'];
            while ($p) { // no cycles
                if ((int) $p === $id) { throw ValidationException::withMessages(['parent_id' => 'A folder cannot be moved inside itself.']); }
                $p = DB::table('dms_folders')->where('id', $p)->value('parent_id');
            }
        }
        $this->guardUnique($d['name'] ?? $f->name, array_key_exists('parent_id', $d) ? $d['parent_id'] : $f->parent_id, $f->project_id, $id);
        DB::table('dms_folders')->where('id', $id)->update($d + ['updated_at' => now()]);

        return response()->json(['data' => DB::table('dms_folders')->find($id)]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $f = DB::table('dms_folders')->whereNull('deleted_at')->find($id) ?? abort(404);
        abort_unless(Hr::isAdmin($request->user()) || (int) $f->created_by === $request->user()->id, 403, 'Only an admin or the folder creator can delete it.');
        if (DB::table('dms_folders')->whereNull('deleted_at')->where('parent_id', $id)->exists() || DB::table('documents')->whereNull('deleted_at')->where('folder_id', $id)->exists()) {
            throw ValidationException::withMessages(['folder' => 'The folder is not empty. Move or delete its contents first.']);
        }
        DB::table('dms_folders')->where('id', $id)->update(['deleted_at' => now()]);

        return response()->json(['message' => 'Folder deleted.']);
    }

    private function guardUnique(string $name, $parentId, $projectId, ?int $ignore): void
    {
        $dup = DB::table('dms_folders')->whereNull('deleted_at')->whereRaw('LOWER(name) = ?', [mb_strtolower(trim($name))])
            ->when($parentId, fn ($q) => $q->where('parent_id', $parentId), fn ($q) => $q->whereNull('parent_id'))->when($projectId, fn ($q) => $q->where('project_id', $projectId), fn ($q) => $q->whereNull('project_id'))
            ->when($ignore, fn ($q) => $q->where('id', '!=', $ignore))->exists();
        if ($dup) { throw ValidationException::withMessages(['name' => 'A folder with this name already exists here.']); }
    }
}
