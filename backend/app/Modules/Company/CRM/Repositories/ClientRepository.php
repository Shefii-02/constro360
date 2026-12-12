<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Repositories;

use App\Modules\Company\CRM\Models\Client;
use App\Modules\Company\CRM\Repositories\Contracts\ClientRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class ClientRepository implements ClientRepositoryInterface
{
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator
    {
        return Client::query()
            ->with('contacts')
            ->addSelect([
                'projects_count' => \Illuminate\Support\Facades\DB::table('projects')->selectRaw('COUNT(*)')
                    ->whereColumn('projects.client_id', 'clients.id')->whereNull('projects.deleted_at'),
                'outstanding' => \Illuminate\Support\Facades\DB::table('invoices as i')
                    ->selectRaw('COALESCE(SUM(i.amount - COALESCE((SELECT SUM(p.amount) FROM payments_received p WHERE p.invoice_id = i.id AND p.deleted_at IS NULL), 0)), 0)')
                    ->whereColumn('i.client_id', 'clients.id')->whereNull('i.deleted_at')->whereIn('i.status', ['sent', 'partially_paid', 'overdue']),
            ])
            ->withCasts(['projects_count' => 'integer', 'outstanding' => 'float'])
            ->when($filters['search'] ?? null, fn ($q, $s) => $q->where(fn ($w) => $w
                ->where('name', 'like', "%{$s}%")->orWhere('company_name', 'like', "%{$s}%")->orWhere('client_code', 'like', "%{$s}%")
                ->orWhere('email', 'like', "%{$s}%")->orWhere('phone', 'like', "%{$s}%")->orWhere('gstin', 'like', "%{$s}%")))
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when($filters['type'] ?? null, fn ($q, $type) => $q->where('type', $type))
            ->latest('id')
            ->paginate((int) ($filters['per_page'] ?? $perPage));
    }

    public function findOrFail(int $id): Client
    {
        return Client::query()->with(['contacts', 'documents'])->findOrFail($id);
    }

    public function create(array $data): Client
    {
        return Client::query()->create($data);
    }

    public function update(Client $client, array $data): Client
    {
        $client->update($data);

        return $client->fresh();
    }

       public function nextCode(): string
    {
        $lastId = Client::withTrashed()
            ->max('id');

        return 'CLNT-' . ((int) $lastId + 1);
    }
}
