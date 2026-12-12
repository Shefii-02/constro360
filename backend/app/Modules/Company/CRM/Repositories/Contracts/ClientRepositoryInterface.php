<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Repositories\Contracts;

use App\Modules\Company\CRM\Models\Client;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ClientRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator;

    public function findOrFail(int $id): Client;

    public function create(array $data): Client;

    public function update(Client $client, array $data): Client;
}
