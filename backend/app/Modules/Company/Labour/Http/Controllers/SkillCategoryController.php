<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Labour\DTOs\SkillCategoryDTO;
use App\Modules\Company\Labour\Http\Requests\StoreSkillCategoryRequest;
use App\Modules\Company\Labour\Http\Resources\SkillCategoryResource;
use App\Modules\Company\Labour\Models\SkillCategory;
use App\Modules\Company\Labour\Services\SkillCategoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class SkillCategoryController extends Controller
{
    public function __construct(
        private readonly SkillCategoryService $service
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return SkillCategoryResource::collection(
            $this->service->list(
                $request->only([
                    'search',
                    'job_type',
                ])
            )
        );
    }

    public function store(
        StoreSkillCategoryRequest $request
    ): JsonResponse {
        $category = $this->service->create(
            SkillCategoryDTO::fromArray(
                $request->validated()
            )
        );

        return (new SkillCategoryResource($category))
            ->response()
            ->setStatusCode(201);
    }

    public function show(
        SkillCategory $skill_category
    ): SkillCategoryResource {
        return new SkillCategoryResource(
            $this->service->find($skill_category->id)
        );
    }

    public function update(
        StoreSkillCategoryRequest $request,
        SkillCategory $skill_category
    ): SkillCategoryResource {
        $category = $this->service->update(
            $skill_category->id,
            SkillCategoryDTO::fromArray(
                $request->validated()
            )
        );

        return new SkillCategoryResource($category);
    }

    public function delete(
        SkillCategory $skill_category
    ): JsonResponse {
        $this->service->delete($skill_category->id);

        return response()->json([
            'message' => 'Skill category deleted successfully.',
        ]);
    }
}
