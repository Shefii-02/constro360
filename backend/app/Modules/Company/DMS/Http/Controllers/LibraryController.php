<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\DMS\Support\Dms;
use App\Modules\Company\HR\Support\Hr;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

/** The document library: search, upload, versions, download / preview, status, move, delete. */
final class LibraryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $u = $request->user();
        $q = Dms::visible(DB::table('documents as d')->whereNull('d.deleted_at'), $u)
            ->when($request->query('project_id'), fn ($b, $v) => $b->where('d.project_id', $v))
            ->when($request->has('folder_id') && $request->query('folder_id') !== '', fn ($b) => $request->query('folder_id') === 'none' ? $b->whereNull('d.folder_id') : $b->where('d.folder_id', $request->query('folder_id')))
            ->when($request->query('category'), fn ($b, $v) => $b->where('d.category', $v))
            ->when($request->query('status'), fn ($b, $v) => $b->where('d.status', $v))
            ->when($request->query('discipline'), fn ($b, $v) => $b->where('d.discipline', $v))
            ->when($request->query('uploaded_by'), fn ($b, $v) => $b->where('d.uploaded_by', $v))
            ->when($request->boolean('expiring'), fn ($b) => $b->whereNotNull('d.expires_on')->whereDate('d.expires_on', '<=', now()->addDays(60)))
            ->when($request->query('search'), fn ($b, $s) => $b->where(fn ($w) => $w->where('d.title', 'like', "%{$s}%")->orWhere('d.doc_number', 'like', "%{$s}%")->orWhere('d.file_name', 'like', "%{$s}%")->orWhere('d.description', 'like', "%{$s}%")->orWhere('d.tags', 'like', "%{$s}%")))
            ->orderBy($request->query('sort') === 'title' ? 'd.title' : ($request->query('sort') === 'number' ? 'd.doc_number' : 'd.id'), $request->query('sort') === 'oldest' ? 'asc' : ($request->query('sort') === 'title' || $request->query('sort') === 'number' ? 'asc' : 'desc'));
        $p = $q->paginate((int) $request->query('per_page', 30), ['d.*']);
        $lk = Dms::lookups();

        return response()->json(['data' => collect($p->items())->map(fn ($d) => Dms::present($d, $lk)), 'meta' => ['current_page' => $p->currentPage(), 'last_page' => $p->lastPage(), 'per_page' => $p->perPage(), 'total' => $p->total()]]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $d = $this->find($request, $id);
        $lk = Dms::lookups();
        $users = $lk['users'];
        $approvals = DB::table('document_approvals')->whereNull('deleted_at')->where('document_id', $id)->orderBy('id')->get()->map(fn ($a) => [
            'id' => $a->id, 'approver_id' => $a->approver_id, 'approver' => $users[$a->approver_id] ?? null, 'status' => $a->status, 'due_date' => $a->due_date, 'message' => $a->message, 'remarks' => $a->remarks,
            'signed_at' => $a->signed_at, 'signature_type' => $a->signature_type, 'signed_name' => $a->signed_name, 'has_signature' => (bool) $a->signature_url, 'signed_version' => $a->signed_version,
            'requested_by' => $users[$a->requested_by] ?? null, 'outdated' => $a->signed_version && (int) $a->signed_version !== (int) $d->version, 'can_sign' => $a->status === 'pending' && (int) $a->approver_id === $request->user()->id,
        ]);

        return response()->json(['data' => Dms::present($d, $lk) + [
            'versions' => DB::table('document_versions')->whereNull('deleted_at')->where('document_id', $id)->orderByDesc('version_no')->get()->map(fn ($v) => ['id' => $v->id, 'version_no' => $v->version_no, 'revision' => $v->revision, 'file_name' => $v->file_name, 'file_size' => $v->file_size, 'notes' => $v->notes, 'changed_by' => $users[$v->changed_by] ?? null, 'changed_at' => $v->changed_at]),
            'approvals' => $approvals,
            'contracts' => DB::table('contracts')->whereNull('deleted_at')->where('document_id', $id)->get(['id', 'contract_number', 'title']),
            'activity' => DB::table('dms_activity as a')->leftJoin('users as u', 'u.id', '=', 'a.user_id')->where('a.document_id', $id)->orderByDesc('a.id')->limit(60)->get(['a.action', 'a.details', 'a.created_at as at', 'u.name as user']),
            'can_edit' => Hr::isAdmin($request->user()) || (int) $d->uploaded_by === $request->user()->id, 'is_current_file' => Dms::exists($d->file_url),
        ]]);
    }

    /** Upload one or many files (`files[]`) or register an external link (`file_url`). */
    public function store(Request $request): JsonResponse
    {
        $d = $request->validate([
            'files' => 'nullable|array|max:20', 'files.*' => 'file|max:51200', 'file' => 'nullable|file|max:51200', 'file_url' => 'nullable|url|max:500',
            'title' => 'nullable|string|max:200', 'category' => 'required|in:'.implode(',', array_keys(Dms::CATEGORIES)), 'project_id' => 'nullable|exists:projects,id', 'folder_id' => 'nullable|exists:dms_folders,id',
            'doc_number' => 'nullable|string|max:60', 'revision' => 'nullable|string|max:20', 'discipline' => 'nullable|in:'.implode(',', Dms::DISCIPLINES), 'description' => 'nullable|string|max:2000',
            'tags' => 'nullable', 'expires_on' => 'nullable|date', 'is_confidential' => 'sometimes|boolean',
        ]);
        $files = array_values(array_filter(array_merge($request->file('files') ?? [], $request->file('file') ? [$request->file('file')] : [])));
        if (! $files && empty($d['file_url'])) { throw ValidationException::withMessages(['files' => 'Choose a file to upload (or give a link).']); }
        $tags = is_array($d['tags'] ?? null) ? $d['tags'] : array_values(array_filter(array_map('trim', explode(',', (string) ($d['tags'] ?? '')))));
        $folderId = $d['folder_id'] ?? Dms::folderFor($d['project_id'] ?? null, ['drawing' => 'drawings', 'contract' => 'contracts', 'boq' => 'boq', 'spec' => 'specs'][$d['category']] ?? 'general');

        $created = [];
        foreach ($files ?: [null] as $i => $file) {
            $meta = $file ? Dms::store($file, $d['project_id'] ?? null) : ['path' => $d['file_url'], 'name' => null, 'mime' => null, 'size' => null, 'checksum' => null];
            $title = count($files) > 1 || empty($d['title']) ? pathinfo($meta['name'] ?? 'Link', PATHINFO_FILENAME) : $d['title'];
            $id = DB::table('documents')->insertGetId([
                'project_id' => $d['project_id'] ?? null, 'folder_id' => $folderId, 'category' => $d['category'], 'title' => mb_substr($title, 0, 200), 'file_url' => $meta['path'], 'version' => 1,
                'doc_number' => count($files) > 1 ? null : ($d['doc_number'] ?? null), 'revision' => $d['revision'] ?? ($d['category'] === 'drawing' ? 'A' : null), 'discipline' => $d['discipline'] ?? null, 'description' => $d['description'] ?? null,
                'tags' => json_encode($tags), 'file_name' => $meta['name'], 'mime_type' => $meta['mime'], 'file_size' => $meta['size'], 'checksum' => $meta['checksum'], 'expires_on' => $d['expires_on'] ?? null,
                'is_confidential' => ! empty($d['is_confidential']), 'status' => 'draft', 'uploaded_by' => $request->user()->id, 'uploaded_at' => now(), 'created_at' => now(), 'updated_at' => now(),
            ]);
            Dms::log($id, $request->user()->id, 'uploaded', $meta['name'] ?? $d['file_url']);
            $created[] = $id;
        }

        return response()->json(['data' => ['ids' => $created]], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $d = $this->find($request, $id, true);
        $v = $request->validate([
            'title' => 'sometimes|string|max:200', 'category' => 'sometimes|in:'.implode(',', array_keys(Dms::CATEGORIES)), 'description' => 'nullable|string|max:2000', 'doc_number' => 'nullable|string|max:60', 'revision' => 'nullable|string|max:20',
            'discipline' => 'nullable|in:'.implode(',', Dms::DISCIPLINES), 'tags' => 'nullable|array', 'expires_on' => 'nullable|date', 'is_confidential' => 'sometimes|boolean', 'folder_id' => 'nullable|exists:dms_folders,id', 'project_id' => 'nullable|exists:projects,id',
        ]);
        if (isset($v['tags'])) { $v['tags'] = json_encode(array_values($v['tags'])); }
        DB::table('documents')->where('id', $id)->update($v + ['updated_at' => now()]);
        Dms::log($id, $request->user()->id, array_key_exists('folder_id', $v) && (int) $v['folder_id'] !== (int) $d->folder_id ? 'moved' : 'edited', implode(', ', array_keys($v)));

        return response()->json(['data' => ['id' => $id]]);
    }

    public function setStatus(Request $request, int $id): JsonResponse
    {
        $d = $this->find($request, $id, true);
        $v = $request->validate(['status' => 'required|in:draft,approved,superseded,archived', 'remarks' => 'nullable|string|max:500']);
        DB::table('documents')->where('id', $id)->update(['status' => $v['status'], 'updated_at' => now()]);
        Dms::log($id, $request->user()->id, 'status', "{$d->status} → {$v['status']}".($v['remarks'] ? " — {$v['remarks']}" : ''));

        return response()->json(['data' => ['status' => $v['status']]]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->find($request, $id, true);
        DB::table('documents')->where('id', $id)->update(['deleted_at' => now()]);
        Dms::log($id, $request->user()->id, 'deleted');

        return response()->json(['message' => 'Document deleted.']);
    }

    /** Move many documents at once. */
    public function bulk(Request $request): JsonResponse
    {
        $v = $request->validate(['ids' => 'required|array|min:1|max:200', 'ids.*' => 'integer', 'action' => 'required|in:move,delete,status', 'folder_id' => 'nullable|exists:dms_folders,id', 'status' => 'nullable|in:draft,approved,superseded,archived']);
        $u = $request->user();
        $rows = DB::table('documents')->whereNull('deleted_at')->whereIn('id', $v['ids'])->get()->filter(fn ($d) => Hr::isAdmin($u) || (int) $d->uploaded_by === $u->id);
        foreach ($rows as $d) {
            if ($v['action'] === 'move') { DB::table('documents')->where('id', $d->id)->update(['folder_id' => $v['folder_id'] ?? null, 'updated_at' => now()]); Dms::log($d->id, $u->id, 'moved'); }
            elseif ($v['action'] === 'delete') { DB::table('documents')->where('id', $d->id)->update(['deleted_at' => now()]); Dms::log($d->id, $u->id, 'deleted'); }
            elseif ($v['action'] === 'status' && ! empty($v['status'])) { DB::table('documents')->where('id', $d->id)->update(['status' => $v['status'], 'updated_at' => now()]); Dms::log($d->id, $u->id, 'status', $v['status']); }
        }

        return response()->json(['data' => ['affected' => $rows->count(), 'skipped' => count($v['ids']) - $rows->count()]]);
    }

    /** Upload a new version. The previous file is preserved in the version history; approvals restart. */
    public function storeVersion(Request $request, int $id): JsonResponse
    {
        $d = $this->find($request, $id, true);
        $v = $request->validate(['file' => 'nullable|file|max:51200', 'file_url' => 'nullable|url|max:500', 'notes' => 'nullable|string|max:500', 'revision' => 'nullable|string|max:20']);
        if (! $request->file('file') && empty($v['file_url'])) { throw ValidationException::withMessages(['file' => 'Choose the new file.']); }
        $meta = $request->file('file') ? Dms::store($request->file('file'), $d->project_id) : ['path' => $v['file_url'], 'name' => null, 'mime' => null, 'size' => null, 'checksum' => null];

        DB::transaction(function () use ($d, $id, $v, $meta, $request) {
            DB::table('document_versions')->insert(['document_id' => $id, 'version_no' => $d->version, 'revision' => $d->revision, 'file_url' => $d->file_url, 'file_name' => $d->file_name, 'mime_type' => $d->mime_type, 'file_size' => $d->file_size,
                'checksum' => $d->checksum, 'notes' => $v['notes'] ?? null, 'changed_by' => $request->user()->id, 'changed_at' => now(), 'created_at' => now(), 'updated_at' => now()]);
            DB::table('documents')->where('id', $id)->update(['file_url' => $meta['path'], 'file_name' => $meta['name'] ?? $d->file_name, 'mime_type' => $meta['mime'] ?? $d->mime_type, 'file_size' => $meta['size'], 'checksum' => $meta['checksum'],
                'version' => $d->version + 1, 'revision' => $v['revision'] ?? $d->revision, 'status' => in_array($d->status, ['approved', 'in_review', 'rejected'], true) ? 'draft' : $d->status, 'updated_at' => now()]);
            DB::table('document_approvals')->where('document_id', $id)->where('status', 'pending')->update(['status' => 'cancelled', 'updated_at' => now()]);
            Dms::log($id, $request->user()->id, 'new_version', 'v'.($d->version + 1).($v['notes'] ?? null ? ' — '.$v['notes'] : ''));
        });

        return response()->json(['data' => ['version' => $d->version + 1]], 201);
    }

    /** Download the current file (or an older `version` number). */
    public function download(Request $request, int $id): Response|JsonResponse
    {
        return $this->deliver($request, $id, false);
    }

    /** Inline preview for PDFs and images. */
    public function preview(Request $request, int $id): Response|JsonResponse
    {
        return $this->deliver($request, $id, true);
    }

    private function deliver(Request $request, int $id, bool $inline): Response|JsonResponse
    {
        $d = $this->find($request, $id);
        $path = $d->file_url;
        $name = $d->file_name ?: basename((string) $path);
        $mime = $d->mime_type;
        if ($request->query('version') && (int) $request->query('version') !== (int) $d->version) {
            $ver = DB::table('document_versions')->where('document_id', $id)->where('version_no', (int) $request->query('version'))->first() ?? abort(404, 'That version does not exist.');
            [$path, $name, $mime] = [$ver->file_url, $ver->file_name ?: basename((string) $ver->file_url), $ver->mime_type];
        }
        if ($path && str_starts_with($path, 'http')) { return response()->json(['url' => $path]); }
        abort_unless(Dms::exists($path), 404, 'The file is missing from storage.');
        if ($inline) { abort_unless(Dms::previewable($mime), 415, 'This file type cannot be previewed — download it instead.'); }

        if (! $inline) { DB::table('documents')->where('id', $id)->increment('download_count'); }
        Dms::log($id, $request->user()->id, $inline ? 'viewed' : 'downloaded', $name.($request->query('version') ? ' (v'.$request->query('version').')' : ''));

        return Storage::response($path, $name, ['Content-Type' => $mime ?: 'application/octet-stream', 'X-Content-Type-Options' => 'nosniff'], $inline ? 'inline' : 'attachment');
    }

    private function find(Request $request, int $id, bool $needEdit = false): object
    {
        $d = DB::table('documents')->whereNull('deleted_at')->find($id) ?? abort(404);
        abort_unless(Dms::canSee($request->user(), $d), 403, 'This document is confidential.');
        abort_if($needEdit && ! (Hr::isAdmin($request->user()) || (int) $d->uploaded_by === $request->user()->id), 403, 'Only the uploader or an admin can change this document.');

        return $d;
    }
}
