<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\HR\Support\Hr;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** "I'm away — let X approve for me." */
final class DelegationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $u = $request->user();
        $names = DB::table('users')->pluck('name', 'id');
        $rows = DB::table('approval_delegations')->when(! Hr::isAdmin($u), fn ($q) => $q->where(fn ($w) => $w->where('user_id', $u->id)->orWhere('delegate_user_id', $u->id)))->orderByDesc('id')->limit(100)->get();

        return response()->json(['data' => $rows->map(fn ($d) => (array) $d + ['user' => $names[$d->user_id] ?? null, 'delegate' => $names[$d->delegate_user_id] ?? null,
            'current' => $d->active && $d->from_date <= now()->toDateString() && $d->to_date >= now()->toDateString()])]);
    }

    public function store(Request $request): JsonResponse
    {
        $d = $request->validate(['delegate_user_id' => 'required|exists:users,id|different:user_id', 'from_date' => 'required|date', 'to_date' => 'required|date|after_or_equal:from_date', 'reason' => 'nullable|string|max:255', 'user_id' => 'nullable|exists:users,id']);
        $owner = Hr::isAdmin($request->user()) && ! empty($d['user_id']) ? (int) $d['user_id'] : $request->user()->id;
        abort_if((int) $d['delegate_user_id'] === $owner, 422, 'You cannot delegate to yourself.');
        $id = DB::table('approval_delegations')->insertGetId(['user_id' => $owner, 'delegate_user_id' => $d['delegate_user_id'], 'from_date' => $d['from_date'], 'to_date' => $d['to_date'], 'reason' => $d['reason'] ?? null, 'active' => true, 'created_at' => now(), 'updated_at' => now()]);

        return response()->json(['data' => DB::table('approval_delegations')->find($id)], 201);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $row = DB::table('approval_delegations')->find($id) ?? abort(404);
        abort_unless((int) $row->user_id === $request->user()->id || Hr::isAdmin($request->user()), 403);
        DB::table('approval_delegations')->where('id', $id)->delete();

        return response()->json(['message' => 'Delegation removed.']);
    }
}
