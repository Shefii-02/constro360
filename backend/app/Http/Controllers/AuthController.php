<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use App\Models\Module;
use App\Models\ModuleFeature;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/**
 * The one piece every module's frontend api slice assumes exists but
 * none of the 18 modules needed to build themselves: an endpoint that
 * turns email+password into the Bearer token every request in this
 * project sends via `Authorization: Bearer {token}`.
 */
final class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::query()->where('email', $data['email'])->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'Invalid credentials.']);
        }

        $token = $user->createToken('api')->plainTextToken;

        $modules = Module::query()->pluck('is_enabled', 'code');

        $features = ModuleFeature::query()->pluck('is_enabled', 'code');

        $permissions = $user->roles()->with('permissions')->get()
            ->pluck('permissions')->flatten()->pluck('code')->unique()->values();

        return response()->json([
            // 'user' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email],
            'user' => new UserResource($user),
            'token' => $token,
            'permissions' => [
                'modules' => $modules,
                'features' => $features,
                'permissions' => $permissions,
            ]
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(null, 204);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => new UserResource($request->user()),]);
    }
}
