<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\DMS\Support\Dms;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class DmsDashboardController extends Controller
{
    public function meta(): JsonResponse
    {
        return response()->json(['data' => [
            'projects' => DB::table('projects')->whereNull('deleted_at')->orderBy('name')->get(['id', 'name', 'project_code']),
            'users' => DB::table('users')->orderBy('name')->get(['id', 'name']),
            'clients' => DB::table('clients')->whereNull('deleted_at')->orderBy('name')->get(['id', 'name']),
            'vendors' => DB::table('vendors')->whereNull('deleted_at')->orderBy('name')->get(['id', 'name']),
            'contractors' => DB::table('contractors')->whereNull('deleted_at')->orderBy('name')->get(['id', 'name']),
            'categories' => collect(Dms::CATEGORIES)->map(fn ($l, $v) => ['value' => $v, 'label' => $l])->values(), 'disciplines' => Dms::DISCIPLINES,
        ]]);
    }

    public function dashboard(Request $request): JsonResponse
    {
        $u = $request->user();
        $pid = $request->integer('project_id') ?: null;
        $docs = fn () => Dms::visible(DB::table('documents as d')->whereNull('d.deleted_at')->when($pid, fn ($q) => $q->where('d.project_id', $pid)), $u);
        $lk = Dms::lookups();
        $c = DB::table('contracts')->whereNull('deleted_at')->when($pid, fn ($q) => $q->where('project_id', $pid));

        return response()->json(['data' => [
            'totals' => ['documents' => $docs()->count(), 'storage_mb' => round((float) $docs()->sum('d.file_size') / 1048576, 1), 'drawings' => $docs()->where('d.category', 'drawing')->count(),
                'in_review' => $docs()->where('d.status', 'in_review')->count(), 'awaiting_my_signature' => DB::table('document_approvals')->whereNull('deleted_at')->where('approver_id', $u->id)->where('status', 'pending')->count(),
                'expiring_docs' => $docs()->whereNotNull('d.expires_on')->whereDate('d.expires_on', '<=', now()->addDays(60))->count(),
                'contracts_active' => (clone $c)->where('status', 'active')->count(), 'contracts_expiring' => (clone $c)->where('status', 'active')->whereBetween('end_date', [now()->toDateString(), now()->addDays(60)->toDateString()])->count()],
            'by_category' => $docs()->groupBy('d.category')->selectRaw('d.category, COUNT(*) c')->orderByDesc('c')->get()->map(fn ($r) => ['category' => $r->category, 'label' => Dms::CATEGORIES[$r->category] ?? $r->category, 'count' => (int) $r->c]),
            'by_status' => $docs()->groupBy('d.status')->selectRaw('d.status, COUNT(*) c')->pluck('c', 'status'),
            'recent' => $docs()->orderByDesc('d.id')->limit(8)->get(['d.*'])->map(fn ($d) => Dms::present($d, $lk)),
            'expiring' => $docs()->whereNotNull('d.expires_on')->whereDate('d.expires_on', '<=', now()->addDays(60))->orderBy('d.expires_on')->limit(8)->get(['d.*'])->map(fn ($d) => Dms::present($d, $lk)),
            'activity' => DB::table('dms_activity as a')->leftJoin('users as us', 'us.id', '=', 'a.user_id')->leftJoin('documents as d', 'd.id', '=', 'a.document_id')->orderByDesc('a.id')->limit(12)->get(['a.action', 'a.details', 'a.created_at as at', 'us.name as user', 'd.title', 'd.id as document_id', 'd.is_confidential', 'd.uploaded_by'])
                ->filter(fn ($a) => ! $a->is_confidential || (int) $a->uploaded_by === $u->id || \App\Modules\Company\HR\Support\Hr::isAdmin($u))->values(),
        ]]);
    }
}
