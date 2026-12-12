<?php

namespace App\Modules\Company\Labour\Repositories;

use App\Modules\Company\Labour\Models\Labourer;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class LabourerRepository
{
    public function paginate(array $filters = []): LengthAwarePaginator
    {
        return Labourer::query()
            ->with([
                'primarySkill',
                'skills',
            ])
            ->when(
                $filters['search'] ?? null,
                function ($query, $search) {
                    $query->where(function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%")
                            ->orWhere('phone', 'like', "%{$search}%");
                    });
                }
            )
            ->when(
                $filters['skill_category_id'] ?? null,
                fn ($q, $id) =>
                    $q->where('skill_category_id', $id)
            )
            ->when(
                $filters['status'] ?? null,
                fn ($q, $status) =>
                    $q->where('status', $status)
            )
            // Project roster: only labourers with attendance on that project, with their days there.
            ->when(
                $filters['project_id'] ?? null,
                function ($q, $projectId) {
                    $worked = fn ($a) => $a->where('project_id', $projectId)->whereIn('status', ['present', 'half_day']);

                    $q->whereHas('attendance', fn ($a) => $a->where('project_id', $projectId))
                        ->withCount(['attendance as attendance_days' => $worked])
                        ->withMax(['attendance as last_attended' => $worked], 'date');
                }
            )
            ->withTrashed()
            ->latest('id')
            ->paginate(
                $filters['per_page'] ?? 15
            );
    }

    public function find(int $id): Labourer
    {
        return Labourer::withTrashed()
            ->with([
                'primarySkill',
                'skills',
            ])
            ->findOrFail($id);
    }

    public function create(array $data): Labourer
    {
        return Labourer::create($data);
    }

    public function update(
        Labourer $labourer,
        array $data
    ): Labourer {
        $labourer->update($data);

        return $labourer->fresh([
            'primarySkill',
            'skills',
        ]);
    }

    public function delete(Labourer $labourer): void
    {
        $labourer->delete();
    }

    public function restore(Labourer $labourer): void
    {
        $labourer->restore();
    }

    public function syncSkills(
        Labourer $labourer,
        array $skillIds
    ): void {
        $labourer->skills()->sync($skillIds);
    }
}
