<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $paginator = UserNotification::where('user_id', $request->user()->id)
            ->latest()
            ->paginate((int) $request->query('per_page', 20));

        return response()->json([
            'data' => $paginator->items(),
            'meta' => [
                'total' => $paginator->total(),
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
            ],
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        return response()->json(['data' => $this->own($request, $id)]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => 'required|string|max:255',
            'message' => 'required|string',
            'type' => 'nullable|string|max:50',
            'priority' => 'nullable|string|max:20',
            'related_model' => 'nullable|string|max:255',
            'related_id' => 'nullable|integer',
            'scheduled_at' => 'nullable|date',
            'user_ids' => 'nullable|array',
            'user_ids.*' => 'integer|exists:users,id',
        ]);

        $receivers = $data['user_ids'] ?? [$request->user()->id];
        unset($data['user_ids']);

        $created = collect($receivers)->unique()->map(fn ($uid) => UserNotification::create(
            array_filter($data, fn ($v) => $v !== null) + ['user_id' => $uid, 'created_by' => $request->user()->id]
        ));

        return response()->json(['data' => $created->values(), 'total_receivers' => $created->count()], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $n = $this->own($request, $id);
        $n->update($request->validate([
            'title' => 'sometimes|string|max:255',
            'message' => 'sometimes|string',
            'type' => 'sometimes|string|max:50',
            'priority' => 'sometimes|string|max:20',
            'scheduled_at' => 'nullable|date',
        ]));

        return response()->json(['data' => $n->fresh()]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->own($request, $id)->delete();

        return response()->json(['message' => 'Deleted']);
    }

    public function markRead(Request $request, int $id): JsonResponse
    {
        $n = $this->own($request, $id);
        $n->update(['read_at' => $n->read_at ?? now()]);

        return response()->json(['data' => $n->fresh()]);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        UserNotification::where('user_id', $request->user()->id)->whereNull('read_at')->update(['read_at' => now()]);

        return response()->json(['message' => 'All marked read']);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        return response()->json([
            'count' => UserNotification::where('user_id', $request->user()->id)->whereNull('read_at')->count(),
        ]);
    }

    /** GET /users/search?q= — used by the async user pickers. */
    public function searchUsers(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));

        $users = User::query()
            ->when($q !== '', fn ($b) => $b->where(fn ($w) => $w
                ->where('name', 'like', "%{$q}%")->orWhere('email', 'like', "%{$q}%")))
            ->orderBy('name')->limit(20)->get(['id', 'name', 'email', 'phone']);

        return response()->json(['data' => $users]);
    }

    /** GET /all-users — paginated user list for the notification receivers screen. */
    public function allUsers(Request $request): JsonResponse
    {
        $p = User::orderBy('name')->paginate((int) $request->query('per_page', 50), ['id', 'name', 'email', 'phone']);

        return response()->json([
            'data' => $p->items(),
            'meta' => ['total' => $p->total(), 'page' => $p->currentPage(), 'per_page' => $p->perPage()],
        ]);
    }

    private function own(Request $request, int $id): UserNotification
    {
        return UserNotification::where('user_id', $request->user()->id)->findOrFail($id);
    }
}
