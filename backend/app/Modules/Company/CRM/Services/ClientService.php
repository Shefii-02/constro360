<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Services;

use App\Modules\Company\CRM\DTOs\ClientDTO;
use App\Modules\Company\CRM\Models\Client;
use App\Modules\Company\CRM\Repositories\ClientRepository;
use App\Modules\Company\CRM\Repositories\Contracts\ClientRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

final class ClientService
{
    public function __construct(private readonly ClientRepositoryInterface $clients,    private readonly ClientRepository $repository) {}

    public function list(array $filters): LengthAwarePaginator
    {
        return $this->clients->paginate($filters);
    }

    public function find(int $id): Client
    {
        return $this->clients->findOrFail($id);
    }

    // public function create(ClientDTO $dto): Client
    // {
    //     return $this->clients->create($dto->toArray());
    // }


    public function create(
        ClientDTO $dto
    ): Client {
        return DB::transaction(
            function () use ($dto) {
                $data = $dto->toArray();

                $data['client_code'] =
                    $this->repository->nextCode();

                return $this->clients->create(
                    $data
                );
            }
        );
    }

    public function update(Client $client, ClientDTO $dto): Client
    {
        return $this->clients->update($client, $dto->toArray());
    }
}
