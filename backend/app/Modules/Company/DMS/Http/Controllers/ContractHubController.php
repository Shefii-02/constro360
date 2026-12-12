<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\DMS\Support\Dms;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Contract register: client / vendor / contractor / NDA etc., with value, term, renewal alerts and the signed document attached. */
final class ContractHubController extends Controller
{
    private const TYPES = ['client', 'vendor', 'contractor', 'subcontract', 'nda', 'employment', 'other'];

    public function index(Request $request): JsonResponse
    {
        $q = DB::table('contracts as c')->whereNull('c.deleted_at')
            ->when($request->query('type'), fn ($b, $v) => $b->where('c.contract_type', $v))
            ->when($request->query('project_id'), fn ($b, $v) => $b->where('c.project_id', $v))
            ->when($request->query('status'), fn ($b, $v) => match ($v) {
                'expiring' => $b->where('c.status', 'active')->whereNotNull('c.end_date')->whereBetween('c.end_date', [now()->toDateString(), now()->addDays(60)->toDateString()]),
                'expired' => $b->where(fn ($w) => $w->where('c.status', 'expired')->orWhere(fn ($x) => $x->where('c.status', 'active')->whereDate('c.end_date', '<', now()))),
                default => $b->where('c.status', $v),
            })
            ->when($request->query('search'), fn ($b, $s) => $b->where(fn ($w) => $w->where('c.title', 'like', "%{$s}%")->orWhere('c.contract_number', 'like', "%{$s}%")->orWhere('c.party_name', 'like', "%{$s}%")))
            ->orderByDesc('c.id');
        $p = $q->paginate((int) $request->query('per_page', 25), ['c.*']);
        $names = $this->partyNames();
        $proj = DB::table('projects')->pluck('name', 'id');

        return response()->json(['data' => collect($p->items())->map(fn ($c) => $this->present($c, $names, $proj)), 'meta' => ['current_page' => $p->currentPage(), 'last_page' => $p->lastPage(), 'per_page' => $p->perPage(), 'total' => $p->total()]]);
    }

    public function summary(): JsonResponse
    {
        $rows = DB::table('contracts')->whereNull('deleted_at')->get();
        $eff = fn ($c) => $c->status === 'active' && $c->end_date && substr((string) $c->end_date, 0, 10) < now()->toDateString() ? 'expired' : $c->status;
        $active = $rows->filter(fn ($c) => $eff($c) === 'active');
        $days = fn ($c) => (int) now()->startOfDay()->diffInDays(\Carbon\Carbon::parse($c->end_date)->startOfDay(), false);

        return response()->json(['data' => [
            'total' => $rows->count(), 'active' => $active->count(), 'expired' => $rows->filter(fn ($c) => $eff($c) === 'expired')->count(), 'draft' => $rows->where('status', 'draft')->count(),
            'active_value' => (float) $active->sum('value'), 'expiring_30' => $active->filter(fn ($c) => $c->end_date && $days($c) >= 0 && $days($c) <= 30)->count(),
            'expiring_90' => $active->filter(fn ($c) => $c->end_date && $days($c) >= 0 && $days($c) <= 90)->count(),
            'by_type' => $rows->groupBy('contract_type')->map->count(), 'by_status' => $rows->groupBy($eff)->map->count(),
        ]]);
    }

    public function show(int $id): JsonResponse
    {
        $c = DB::table('contracts')->whereNull('deleted_at')->find($id) ?? abort(404);
        $doc = $c->document_id ? DB::table('documents')->whereNull('deleted_at')->find($c->document_id) : null;

        return response()->json(['data' => $this->present($c, $this->partyNames(), DB::table('projects')->pluck('name', 'id')) + ['terms' => $c->terms,
            'document' => $doc ? ['id' => $doc->id, 'title' => $doc->title, 'file_name' => $doc->file_name, 'status' => $doc->status, 'version' => $doc->version] : null,
            'activity' => DB::table('dms_activity as a')->leftJoin('users as u', 'u.id', '=', 'a.user_id')->where('a.contract_id', $id)->orderByDesc('a.id')->limit(30)->get(['a.action', 'a.details', 'a.created_at as at', 'u.name as user'])]]);
    }

    public function store(Request $request): JsonResponse
    {
        $d = $this->validated($request, false);
        $id = DB::transaction(function () use ($d, $request) {
            $doc = null;
            if ($request->file('file')) {
                $meta = Dms::store($request->file('file'), $d['project_id'] ?? null);
                $doc = DB::table('documents')->insertGetId(['project_id' => $d['project_id'] ?? null, 'folder_id' => Dms::folderFor($d['project_id'] ?? null, 'contracts'), 'category' => 'contract', 'title' => mb_substr($d['title'], 0, 200),
                    'file_url' => $meta['path'], 'file_name' => $meta['name'], 'mime_type' => $meta['mime'], 'file_size' => $meta['size'], 'checksum' => $meta['checksum'], 'version' => 1, 'status' => 'draft', 'tags' => json_encode(['contract']),
                    'uploaded_by' => $request->user()->id, 'uploaded_at' => now(), 'created_at' => now(), 'updated_at' => now()]);
                Dms::log($doc, $request->user()->id, 'uploaded', $meta['name']);
            }
            $year = date('Y');
            $no = sprintf('CTR-%s-%04d', $year, DB::table('contracts')->where('contract_number', 'like', "CTR-{$year}-%")->count() + 1);
            $id = DB::table('contracts')->insertGetId($d + ['contract_number' => $no, 'document_id' => $doc, 'file_url' => null, 'created_by' => $request->user()->id, 'created_at' => now(), 'updated_at' => now()]);
            Dms::log($doc, $request->user()->id, 'contract_created', $no, $id);

            return $id;
        });

        return response()->json(['data' => ['id' => $id]], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $c = DB::table('contracts')->whereNull('deleted_at')->find($id) ?? abort(404);
        $d = $this->validated($request, true);
        if ($request->file('file')) {
            $meta = Dms::store($request->file('file'), $c->project_id);
            $doc = DB::table('documents')->insertGetId(['project_id' => $c->project_id, 'folder_id' => Dms::folderFor($c->project_id, 'contracts'), 'category' => 'contract', 'title' => mb_substr($d['title'] ?? $c->title ?? $c->contract_number, 0, 200),
                'file_url' => $meta['path'], 'file_name' => $meta['name'], 'mime_type' => $meta['mime'], 'file_size' => $meta['size'], 'checksum' => $meta['checksum'], 'version' => 1, 'status' => 'draft', 'tags' => json_encode(['contract']),
                'uploaded_by' => $request->user()->id, 'uploaded_at' => now(), 'created_at' => now(), 'updated_at' => now()]);
            $d['document_id'] = $doc;
        }
        DB::table('contracts')->where('id', $id)->update($d + ['updated_at' => now()]);
        Dms::log($d['document_id'] ?? $c->document_id, $request->user()->id, 'contract_updated', implode(', ', array_keys($d)), $id);

        return response()->json(['data' => ['id' => $id]]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        DB::table('contracts')->where('id', $id)->update(['deleted_at' => now()]);
        Dms::log(null, $request->user()->id, 'contract_deleted', "#{$id}", $id);

        return response()->json(['message' => 'Contract deleted.']);
    }

    private function validated(Request $request, bool $partial): array
    {
        $req = $partial ? 'sometimes' : 'required';
        $d = $request->validate([
            'title' => "$req|string|max:200", 'contract_type' => "$req|in:".implode(',', self::TYPES), 'party_type' => "$req|in:client,vendor,contractor,other", 'party_id' => 'nullable|integer', 'party_name' => 'nullable|string|max:200',
            'project_id' => 'nullable|exists:projects,id', 'status' => 'sometimes|in:draft,active,expired,terminated,completed', 'value' => 'nullable|numeric|min:0', 'start_date' => 'nullable|date', 'end_date' => 'nullable|date|after_or_equal:start_date',
            'signed_on' => 'nullable|date', 'renewal_date' => 'nullable|date', 'notice_days' => 'nullable|integer|min:0|max:365', 'terms' => 'nullable|string|max:5000', 'file' => 'nullable|file|max:51200',
        ]);
        unset($d['file']);
        if (($d['party_type'] ?? null) && $d['party_type'] !== 'other' && empty($d['party_id']) && empty($d['party_name'])) {
            throw ValidationException::withMessages(['party_id' => 'Choose the party.']);
        }

        return $d;
    }

    private function partyNames(): array
    {
        return ['client' => DB::table('clients')->pluck('name', 'id')->all(), 'vendor' => DB::table('vendors')->pluck('name', 'id')->all(), 'contractor' => DB::table('contractors')->pluck('name', 'id')->all()];
    }

    private function present(object $c, array $names, $proj): array
    {
        $days = $c->end_date ? (int) now()->startOfDay()->diffInDays(\Carbon\Carbon::parse($c->end_date)->startOfDay(), false) : null;
        $status = $c->status === 'active' && $days !== null && $days < 0 ? 'expired' : $c->status;
        $renew = $c->renewal_date ? (int) now()->startOfDay()->diffInDays(\Carbon\Carbon::parse($c->renewal_date)->startOfDay(), false) : null;

        return ['id' => $c->id, 'contract_number' => $c->contract_number, 'title' => $c->title ?: $c->contract_number, 'contract_type' => $c->contract_type, 'party_type' => $c->party_type, 'party_id' => $c->party_id,
            'party' => $c->party_name ?: ($names[$c->party_type][$c->party_id] ?? null), 'party_name' => $c->party_name, 'project_id' => $c->project_id, 'project' => $proj[$c->project_id] ?? null, 'status' => $status, 'stored_status' => $c->status,
            'value' => $c->value !== null ? (float) $c->value : null, 'start_date' => $c->start_date, 'end_date' => $c->end_date, 'signed_on' => $c->signed_on, 'renewal_date' => $c->renewal_date, 'notice_days' => (int) $c->notice_days,
            'days_to_expiry' => $days, 'needs_notice' => $status === 'active' && $days !== null && $days >= 0 && $days <= (int) $c->notice_days, 'renewal_in_days' => $renew, 'document_id' => $c->document_id];
    }
}
