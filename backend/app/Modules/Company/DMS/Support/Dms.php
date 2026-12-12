<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Support;

use App\Models\User;
use App\Modules\Company\HR\Support\Hr;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/** Storage, audit trail and presentation helpers for the document module. */
final class Dms
{
    public const CATEGORIES = [
        'drawing' => 'Drawing', 'boq' => 'BOQ / estimate', 'spec' => 'Specification', 'contract' => 'Contract / agreement', 'correspondence' => 'Correspondence',
        'report' => 'Report', 'certificate' => 'Certificate / licence', 'photo' => 'Photo', 'other' => 'Other',
    ];
    public const DISCIPLINES = ['architectural', 'structural', 'civil', 'mep', 'electrical', 'plumbing', 'hvac', 'fire', 'landscape', 'other'];
    public const STATUSES = ['draft', 'in_review', 'approved', 'rejected', 'superseded', 'archived'];
    private const BLOCKED = ['php', 'phtml', 'phar', 'exe', 'bat', 'cmd', 'sh', 'js', 'mjs', 'jar', 'msi', 'com', 'scr', 'vbs', 'ps1', 'html', 'htm', 'svg', 'hta'];
    private const PREVIEWABLE = ['application/pdf', 'image/png', 'image/jpeg', 'image/gif', 'image/webp'];

    /** @return array{path:string,name:string,mime:?string,size:int,checksum:string} */
    public static function store(UploadedFile $file, int|string|null $projectId): array
    {
        $projectId = $projectId ? (int) $projectId : null;
        $ext = strtolower($file->getClientOriginalExtension());
        if (in_array($ext, self::BLOCKED, true)) {
            throw ValidationException::withMessages(['file' => ".{$ext} files are not allowed for security reasons."]);
        }
        $path = $file->storeAs('dms/'.($projectId ?: 'company').'/'.date('Y'), bin2hex(random_bytes(16)).($ext ? ".{$ext}" : ''));

        return ['path' => $path, 'name' => $file->getClientOriginalName(), 'mime' => $file->getClientMimeType(), 'size' => (int) $file->getSize(), 'checksum' => hash_file('sha256', $file->getRealPath())];
    }

    public static function previewable(?string $mime): bool
    {
        return in_array((string) $mime, self::PREVIEWABLE, true);
    }

    public static function exists(?string $path): bool
    {
        return $path && ! str_starts_with($path, 'http') && Storage::exists($path);
    }

    public static function log(?int $documentId, ?int $userId, string $action, ?string $details = null, ?int $contractId = null): void
    {
        DB::table('dms_activity')->insert(['document_id' => $documentId, 'contract_id' => $contractId, 'user_id' => $userId, 'action' => $action, 'details' => $details ? mb_substr($details, 0, 500) : null,
            'ip' => request()?->ip(), 'created_at' => now(), 'updated_at' => now()]);
    }

    public static function notify(?int $userId, string $title, string $message, ?int $by = null, string $priority = 'normal'): void
    {
        if (! $userId || $userId === $by || ! \Illuminate\Support\Facades\Schema::hasTable('user_notifications')) { return; }
        DB::table('user_notifications')->insert(['user_id' => $userId, 'created_by' => $by, 'title' => mb_substr($title, 0, 250), 'message' => $message, 'type' => 'dms', 'priority' => $priority,
            'related_model' => 'document', 'created_at' => now(), 'updated_at' => now()]);
    }

    /** Confidential documents are visible only to their uploader, admins and named reviewers. */
    public static function visible($query, User $user, string $alias = 'd')
    {
        if (Hr::isAdmin($user)) { return $query; }

        return $query->where(fn ($q) => $q->where("{$alias}.is_confidential", false)->orWhere("{$alias}.uploaded_by", $user->id)
            ->orWhereExists(fn ($e) => $e->select(DB::raw(1))->from('document_approvals as da')->whereColumn('da.document_id', "{$alias}.id")->where('da.approver_id', $user->id)));
    }

    public static function canSee(User $user, object $doc): bool
    {
        return ! $doc->is_confidential || Hr::isAdmin($user) || (int) $doc->uploaded_by === $user->id
            || DB::table('document_approvals')->where('document_id', $doc->id)->where('approver_id', $user->id)->exists();
    }

    public static function present(object $d, array $lookups = []): array
    {
        $exp = $d->expires_on ? (int) now()->startOfDay()->diffInDays(\Carbon\Carbon::parse($d->expires_on)->startOfDay(), false) : null;

        return [
            'id' => $d->id, 'title' => $d->title, 'category' => $d->category, 'category_label' => self::CATEGORIES[$d->category] ?? $d->category, 'doc_number' => $d->doc_number, 'revision' => $d->revision,
            'discipline' => $d->discipline, 'status' => $d->status, 'description' => $d->description, 'tags' => is_string($d->tags) ? (json_decode($d->tags, true) ?: []) : ($d->tags ?? []),
            'file_name' => $d->file_name, 'mime_type' => $d->mime_type, 'file_size' => $d->file_size !== null ? (int) $d->file_size : null, 'version' => (int) $d->version,
            'project_id' => $d->project_id, 'project' => $lookups['projects'][$d->project_id] ?? null, 'folder_id' => $d->folder_id, 'folder' => $lookups['folders'][$d->folder_id] ?? null,
            'uploaded_by' => $d->uploaded_by, 'uploader' => $lookups['users'][$d->uploaded_by] ?? null, 'uploaded_at' => $d->uploaded_at ?? $d->created_at, 'updated_at' => $d->updated_at,
            'expires_on' => $d->expires_on, 'expires_in_days' => $exp, 'is_confidential' => (bool) $d->is_confidential, 'download_count' => (int) $d->download_count,
            'is_link' => (bool) ($d->file_url && str_starts_with((string) $d->file_url, 'http')), 'can_preview' => self::previewable($d->mime_type),
        ];
    }

    public static function lookups(): array
    {
        return ['projects' => DB::table('projects')->pluck('name', 'id')->all(), 'users' => DB::table('users')->pluck('name', 'id')->all(), 'folders' => DB::table('dms_folders')->pluck('name', 'id')->all()];
    }

    /** Create the standard folder set for a project the first time it is browsed. */
    public static function ensureProjectFolders(int|string $projectId): void
    {
        $projectId = (int) $projectId;
        if (DB::table('dms_folders')->where('project_id', $projectId)->whereNull('deleted_at')->exists()) { return; }
        foreach (['Drawings' => 'drawings', 'Contracts & Agreements' => 'contracts', 'BOQ & Estimates' => 'boq', 'Specifications' => 'specs', 'Correspondence' => 'general', 'Quality & Safety' => 'quality', 'Site Photos' => 'general', 'Reports' => 'general'] as $n => $k) {
            DB::table('dms_folders')->insert(['name' => $n, 'kind' => $k, 'project_id' => $projectId, 'created_at' => now(), 'updated_at' => now()]);
        }
    }

    public static function folderFor(int|string|null $projectId, string $kind): ?int
    {
        $projectId = $projectId ? (int) $projectId : null;
        if ($projectId) { self::ensureProjectFolders($projectId); }

        return DB::table('dms_folders')->whereNull('deleted_at')->where('kind', $kind)->when($projectId, fn ($q) => $q->where('project_id', $projectId), fn ($q) => $q->whereNull('project_id'))->whereNull('parent_id')->value('id');
    }
}
