<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Company\ApprovalWorkflow\Support\ApprovalEngine as Engine;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** One-click approve / reject from an emailed link (no login). Single use, expires in 7 days, bound to the approver and level. */
final class PublicApprovalController extends Controller
{
    public function __construct(private readonly Engine $engine) {}

    public function show(string $token): Response
    {
        [$tok, $req, $err] = $this->load($token);
        if ($err) { return $this->page('Approval link', "<p class='err'>{$err}</p>"); }
        $entity = $this->engine->entity($req->reference_type, (int) $req->reference_id);
        $lines = collect($entity['lines'] ?? [])->filter(fn ($l) => $l[1] !== null && $l[1] !== '')->map(fn ($l) => '<tr><td>'.e($l[0]).'</td><td>'.e((string) $l[1]).'</td></tr>')->implode('');
        $amount = $req->amount ? '<p class="amt">₹'.number_format((float) $req->amount).'</p>' : '';
        $by = e((string) DB::table('users')->where('id', $req->created_by)->value('name'));

        return $this->page('Approval request', '<h2>'.e($req->title).'</h2>'.$amount."<p class='sub'>Requested by {$by} · level {$req->current_level}</p><table>{$lines}</table>"
            .'<form method="POST"><textarea name="remarks" placeholder="Remarks (required to reject)" rows="3"></textarea>'
            .'<div class="row"><button name="action" value="approved" class="ok">Approve</button><button name="action" value="rejected" class="no">Reject</button></div></form>');
    }

    public function decide(Request $request, string $token): Response
    {
        [$tok, $req, $err] = $this->load($token);
        if ($err) { return $this->page('Approval link', "<p class='err'>{$err}</p>"); }
        $d = $request->validate(['action' => 'required|in:approved,rejected', 'remarks' => 'nullable|string|max:1000']);
        $user = User::findOrFail($tok->user_id);
        try {
            $this->engine->act($user, (int) $req->id, $d['action'], $d['remarks'] ?? null, 'email');
            DB::table('approval_tokens')->where('id', $tok->id)->update(['used_at' => now()]);
        } catch (ValidationException $e) {
            return $this->page('Could not record decision', '<p class="err">'.e(collect($e->errors())->flatten()->first()).'</p><p><a href="">Back</a></p>');
        }

        return $this->page('Done', '<p class="okmsg">'.($d['action'] === 'approved' ? '✅ You approved' : '❌ You rejected').' “'.e($req->title).'”. Thank you.</p>');
    }

    private function load(string $token): array
    {
        $tok = DB::table('approval_tokens')->where('token_hash', hash('sha256', $token))->first();
        if (! $tok) { return [null, null, 'This link is invalid.']; }
        if ($tok->used_at) { return [null, null, 'This link was already used.']; }
        if (now()->greaterThan($tok->expires_at)) { return [null, null, 'This link has expired. Open the portal to decide.']; }
        $req = DB::table('approval_requests')->whereNull('deleted_at')->find($tok->approval_request_id);
        if (! $req || ! in_array($req->status, ['pending', 'escalated'], true)) { return [null, null, 'This request has already been decided.']; }
        if ((int) $req->current_level !== (int) DB::table('approval_levels')->where('id', $tok->level_id)->value('sequence')) { return [null, null, 'This request has moved to another level.']; }

        return [$tok, $req, null];
    }

    private function page(string $title, string $body): Response
    {
        $html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'.e($title).'</title><style>'
            .'body{font:15px system-ui,sans-serif;background:#f6f5f1;margin:0;padding:24px;color:#1b2430}main{max-width:480px;margin:0 auto;background:#fff;border:1px solid #e1ded4;border-radius:14px;padding:24px}'
            .'h2{margin:0 0 4px}.amt{font-size:26px;font-weight:700;margin:6px 0}.sub{color:#6b7686;margin:0 0 12px}table{width:100%;border-collapse:collapse;margin:8px 0 16px}td{padding:6px 0;border-bottom:1px solid #eee}td:first-child{color:#6b7686;width:40%}'
            .'textarea{width:100%;border:1px solid #e1ded4;border-radius:8px;padding:10px;font:inherit;box-sizing:border-box}.row{display:flex;gap:10px;margin-top:12px}button{flex:1;padding:12px;border:0;border-radius:10px;font:600 15px inherit;color:#fff;cursor:pointer}.ok{background:#3c8067}.no{background:#c1440e}.err{color:#c1440e}.okmsg{font-size:17px}'
            .'</style></head><body><main>'.$body.'</main></body></html>';

        return response($html, 200)->header('Content-Type', 'text/html; charset=utf-8');
    }
}
