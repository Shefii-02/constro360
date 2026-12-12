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

/**
 * Document review and signing. A reviewer signs by drawing or typing their name; we record time, IP, the document version
 * and its SHA-256 checksum, so the signature is bound to exactly what they saw. (This is click-to-sign evidence, not a
 * government-certified digital signature certificate.)
 */
final class ReviewController extends Controller
{
    /** Ask one or more people to review & sign the current version. */
    public function request(Request $request, int $id): JsonResponse
    {
        $doc = DB::table('documents')->whereNull('deleted_at')->find($id) ?? abort(404);
        abort_unless(Dms::canSee($request->user(), $doc), 403);
        $v = $request->validate(['approver_ids' => 'required|array|min:1|max:10', 'approver_ids.*' => 'integer|exists:users,id', 'due_date' => 'nullable|date|after_or_equal:today', 'message' => 'nullable|string|max:500']);
        $ids = collect($v['approver_ids'])->unique()->reject(fn ($u) => DB::table('document_approvals')->where('document_id', $id)->where('approver_id', $u)->where('status', 'pending')->exists());
        if ($ids->isEmpty()) { throw ValidationException::withMessages(['approver_ids' => 'Those people already have a pending review on this document.']); }

        DB::transaction(function () use ($ids, $id, $doc, $v, $request) {
            foreach ($ids as $uid) {
                DB::table('document_approvals')->insert(['document_id' => $id, 'approver_id' => $uid, 'status' => 'pending', 'due_date' => $v['due_date'] ?? null, 'message' => $v['message'] ?? null, 'requested_by' => $request->user()->id, 'created_at' => now(), 'updated_at' => now()]);
                Dms::notify((int) $uid, 'Document review requested: '.$doc->title, ($v['message'] ?? 'Please review and sign.').($v['due_date'] ?? null ? ' Due '.$v['due_date'] : ''), $request->user()->id);
            }
            DB::table('documents')->where('id', $id)->update(['status' => 'in_review', 'updated_at' => now()]);
            Dms::log($id, $request->user()->id, 'review_requested', DB::table('users')->whereIn('id', $ids->all())->pluck('name')->implode(', '));
        });

        return response()->json(['data' => ['requested' => $ids->count()]], 201);
    }

    public function sign(Request $request, int $approvalId): JsonResponse
    {
        $a = $this->mine($request, $approvalId);
        $v = $request->validate(['signature_type' => 'required|in:drawn,typed', 'signature_data' => 'required_if:signature_type,drawn|nullable|string|max:400000', 'signed_name' => 'required|string|max:150', 'remarks' => 'nullable|string|max:500', 'agree' => 'accepted']);
        $doc = DB::table('documents')->find($a->document_id);

        $sigPath = null;
        if ($v['signature_type'] === 'drawn') {
            if (! preg_match('#^data:image/png;base64,([A-Za-z0-9+/=]+)$#', (string) $v['signature_data'], $m)) { throw ValidationException::withMessages(['signature_data' => 'Draw your signature in the box.']); }
            $bin = base64_decode($m[1], true);
            if ($bin === false || strlen($bin) > 300000 || @getimagesizefromstring($bin) === false) { throw ValidationException::withMessages(['signature_data' => 'The signature image is invalid.']); }
            if (! $this->hasInk($bin)) { throw ValidationException::withMessages(['signature_data' => 'Please draw your signature in the box.']); }
            $sigPath = 'dms/signatures/'.bin2hex(random_bytes(16)).'.png';
            Storage::put($sigPath, $bin);
        }

        DB::transaction(function () use ($a, $doc, $v, $sigPath, $request) {
            DB::table('document_approvals')->where('id', $a->id)->update(['status' => 'approved', 'signed_at' => now(), 'signature_url' => $sigPath, 'signature_type' => $v['signature_type'], 'signed_name' => $v['signed_name'], 'remarks' => $v['remarks'] ?? null,
                'signed_ip' => $request->ip(), 'signed_checksum' => $doc->checksum, 'signed_version' => $doc->version, 'updated_at' => now()]);
            Dms::log($doc->id, $request->user()->id, 'signed', "v{$doc->version} signed by {$v['signed_name']}");
            $this->resolve((int) $doc->id, $request->user()->id);
        });
        Dms::notify($a->requested_by, 'Signed: '.$doc->title, $v['signed_name'].' approved and signed.', $request->user()->id);

        return response()->json(['data' => ['status' => DB::table('documents')->where('id', $doc->id)->value('status')]]);
    }

    public function reject(Request $request, int $approvalId): JsonResponse
    {
        $a = $this->mine($request, $approvalId);
        $v = $request->validate(['remarks' => 'required|string|max:500']);
        $doc = DB::table('documents')->find($a->document_id);
        DB::transaction(function () use ($a, $doc, $v, $request) {
            DB::table('document_approvals')->where('id', $a->id)->update(['status' => 'rejected', 'remarks' => $v['remarks'], 'signed_at' => now(), 'signed_ip' => $request->ip(), 'signed_version' => $doc->version, 'updated_at' => now()]);
            Dms::log($doc->id, $request->user()->id, 'review_rejected', $v['remarks']);
            $this->resolve((int) $doc->id, $request->user()->id);
        });
        Dms::notify($a->requested_by, 'Review rejected: '.$doc->title, $v['remarks'], $request->user()->id, 'high');

        return response()->json(['data' => ['status' => DB::table('documents')->where('id', $doc->id)->value('status')]]);
    }

    public function cancel(Request $request, int $approvalId): JsonResponse
    {
        $a = DB::table('document_approvals')->whereNull('deleted_at')->find($approvalId) ?? abort(404);
        abort_unless((int) $a->requested_by === $request->user()->id || Hr::isAdmin($request->user()), 403);
        abort_unless($a->status === 'pending', 422, 'Only a pending review can be withdrawn.');
        DB::table('document_approvals')->where('id', $approvalId)->update(['status' => 'cancelled', 'updated_at' => now()]);
        Dms::log((int) $a->document_id, $request->user()->id, 'review_withdrawn');
        $this->resolve((int) $a->document_id, $request->user()->id);

        return response()->json(['message' => 'Review withdrawn.']);
    }

    /** Reviews waiting for me (`mine`, default) or that I requested (`requested`). */
    public function index(Request $request): JsonResponse
    {
        $u = $request->user();
        $scope = $request->query('scope', 'mine');
        $users = DB::table('users')->pluck('name', 'id');
        $rows = DB::table('document_approvals as a')->whereNull('a.deleted_at')->join('documents as d', 'd.id', '=', 'a.document_id')->whereNull('d.deleted_at')
            ->when($scope === 'mine', fn ($q) => $q->where('a.approver_id', $u->id)->where('a.status', 'pending'), fn ($q) => $q->where('a.requested_by', $u->id)->whereIn('a.status', ['pending', 'approved', 'rejected']))
            ->orderByDesc('a.id')->limit(100)->get(['a.id', 'a.status', 'a.due_date', 'a.message', 'a.approver_id', 'a.requested_by', 'a.signed_at', 'a.remarks', 'd.id as document_id', 'd.title', 'd.doc_number', 'd.revision', 'd.version', 'd.category']);

        return response()->json(['data' => $rows->map(fn ($r) => (array) $r + ['approver' => $users[$r->approver_id] ?? null, 'requested_by_name' => $users[$r->requested_by] ?? null, 'overdue' => $r->status === 'pending' && $r->due_date && substr((string) $r->due_date, 0, 10) < now()->toDateString()])]);
    }

    /** Signature image (only visible to people who can see the document). */
    public function signature(Request $request, int $approvalId): Response
    {
        $a = DB::table('document_approvals')->find($approvalId) ?? abort(404);
        $doc = DB::table('documents')->find($a->document_id) ?? abort(404);
        abort_unless(Dms::canSee($request->user(), $doc) && $a->signature_url && Storage::exists($a->signature_url), 404);

        return Storage::response($a->signature_url, 'signature.png', ['Content-Type' => 'image/png', 'X-Content-Type-Options' => 'nosniff'], 'inline');
    }

    /** After any review change, set the document's overall status. */
    private function resolve(int $docId, int $userId): void
    {
        $rows = DB::table('document_approvals')->whereNull('deleted_at')->where('document_id', $docId)->whereIn('status', ['pending', 'approved', 'rejected'])->get();
        $cur = DB::table('documents')->where('id', $docId)->first();
        $rows = $rows->filter(fn ($r) => $r->status === 'pending' || (int) $r->signed_version === (int) $cur->version);
        if ($rows->isEmpty()) { return; }
        $new = $rows->contains('status', 'rejected') ? 'rejected' : ($rows->contains('status', 'pending') ? 'in_review' : 'approved');
        if ($cur->status !== $new) {
            DB::table('documents')->where('id', $docId)->update(['status' => $new, 'updated_at' => now()]);
            Dms::log($docId, $userId, 'status', "{$cur->status} → {$new}");
        }
    }

    /** True if the PNG contains at least a few non-transparent pixels (i.e. something was actually drawn). */
    private function hasInk(string $bin): bool
    {
        if (! function_exists('imagecreatefromstring')) { return true; } // cannot inspect without GD; the client also blocks empty pads
        $im = @imagecreatefromstring($bin);
        if (! $im) { return false; }
        $w = imagesx($im); $h = imagesy($im); $ink = 0;
        for ($x = 0; $x < $w; $x += max(1, intdiv($w, 150))) {
            for ($y = 0; $y < $h; $y += max(1, intdiv($h, 60))) {
                if (((imagecolorat($im, $x, $y) >> 24) & 0x7F) < 100) { if (++$ink >= 3) { imagedestroy($im); return true; } } // alpha < ~80% transparent
            }
        }
        imagedestroy($im);

        return false;
    }

    private function mine(Request $request, int $id): object
    {
        $a = DB::table('document_approvals')->whereNull('deleted_at')->find($id) ?? abort(404);
        abort_unless((int) $a->approver_id === $request->user()->id, 403, 'This review is assigned to someone else.');
        abort_unless($a->status === 'pending', 422, 'This review has already been completed.');

        return $a;
    }
}
