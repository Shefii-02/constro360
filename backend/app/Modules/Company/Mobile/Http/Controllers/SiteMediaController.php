<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Mobile\Http\Requests\StoreSiteMediaRequest;
use App\Modules\Company\Mobile\Models\DailyProgressReport;
use App\Modules\Company\Mobile\Models\SiteMedia;
use App\Modules\Company\Mobile\Services\SiteMediaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

final class SiteMediaController extends Controller
{
    public function __construct(private readonly SiteMediaService $service) {}

    public function store(StoreSiteMediaRequest $request): JsonResponse
    {
        $media = $this->service->attach(
            (int) $request->validated('project_id'),
            $request->validated('related_type'),
            (int) $request->validated('related_id'),
            $request->validated('file_url'),
            $request->validated('type'),
            $request->user()
        );

        return response()->json($media, 201);
    }

    /** Real photo upload: private storage, plus where and when it was taken. */
    public function upload(Request $request): JsonResponse
    {
        $d = $request->validate([
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'related_type' => ['required', 'in:dpr'],
            'related_id' => ['required', 'integer'],
            'file' => ['required', 'file', 'max:10240', 'mimes:jpg,jpeg,png,webp,heic'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'accuracy_m' => ['nullable', 'numeric', 'min:0'],
            'captured_at' => ['nullable', 'date'],
            'caption' => ['nullable', 'string', 'max:255'],
        ]);

        $dpr = DailyProgressReport::query()->find($d['related_id']);
        if (! $dpr || $dpr->project_id !== (int) $d['project_id'] || $dpr->submitted_by !== $request->user()->id) {
            throw ValidationException::withMessages(['related_id' => 'Photos can only be added to your own report on this project.']);
        }

        $file = $request->file('file');
        $path = $file->storeAs("site-media/{$d['project_id']}", bin2hex(random_bytes(16)).'.'.strtolower($file->getClientOriginalExtension() ?: 'jpg'));

        $media = SiteMedia::create([
            'project_id' => $d['project_id'],
            'related_type' => 'dpr',
            'related_id' => $d['related_id'],
            'file_path' => $path,
            'type' => 'photo',
            'mime' => $file->getMimeType(),
            'size_bytes' => $file->getSize(),
            'latitude' => $d['latitude'] ?? null,
            'longitude' => $d['longitude'] ?? null,
            'accuracy_m' => $d['accuracy_m'] ?? null,
            'captured_at' => $d['captured_at'] ?? now(),
            'caption' => $d['caption'] ?? null,
            'uploaded_by' => $request->user()->id,
            'uploaded_at' => now(),
        ]);

        return response()->json(['data' => [
            'id' => $media->id,
            'url' => "/api/company/mobile/site-media/{$media->id}/file",
            'latitude' => $media->latitude,
            'longitude' => $media->longitude,
            'captured_at' => $media->captured_at?->toIso8601String(),
        ]], 201);
    }

    public function file(SiteMedia $siteMedia)
    {
        abort_unless($siteMedia->file_path && Storage::exists($siteMedia->file_path), 404);

        return Storage::response($siteMedia->file_path, basename($siteMedia->file_path), [
            'Content-Type' => $siteMedia->mime ?: 'image/jpeg',
            'X-Content-Type-Options' => 'nosniff',
        ], 'inline');
    }
}
