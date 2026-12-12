<?php
namespace App\Modules\Company\Labour\Services;

use App\Modules\Company\Labour\Data\LabourerData;
use App\Modules\Company\Labour\Models\Labourer;
use App\Modules\Company\Labour\Repositories\LabourerRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class LabourerService
{
    public function __construct(
        protected LabourerRepository $repository
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->repository->paginate($filters);
    }

    public function find(int $id): Labourer
    {
        return $this->repository->find($id);
    }

    public function create(LabourerData $data): Labourer
    {
        return DB::transaction(function () use ($data) {
            $labourer = $this->repository->create(
                $data->toArray()
            );

            // Primary + secondary skills
            $this->repository->syncSkills(
                $labourer,
                $data->skillIds()
            );

            return $this->repository->find($labourer->id);
        });
    }

    public function update(
        Labourer $labourer,
        LabourerData $data
    ): Labourer {
        return DB::transaction(function () use ($labourer, $data) {
            $this->repository->update(
                $labourer,
                $data->toArray()
            );

            // Replaces existing skills.
            // Primary is always included.
            $this->repository->syncSkills(
                $labourer,
                $data->skillIds()
            );

            return $this->repository->find($labourer->id);
        });
    }

    public function delete(Labourer $labourer): void
    {
        $this->repository->delete($labourer);
    }

    public function restore(Labourer $labourer): Labourer
    {
        $this->repository->restore($labourer);

        return $this->repository->find($labourer->id);
    }
}
