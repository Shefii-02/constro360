<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class InvoiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'invoice_number' => $this->invoice_number,
            'project_id' => $this->project_id,
            'client' => $this->whenLoaded('client', fn () => $this->client ? [
                'id' => $this->client->id,
                'name' => $this->client->name,
            ] : null),
            'project' => $this->whenLoaded('project', fn () => $this->project ? [
                'id' => $this->project->id,
                'name' => $this->project->name,
                'code' => $this->project->project_code,
            ] : null),
            'invoice_date' => $this->invoice_date?->toDateString(),
            'supply_type' => $this->supply_type,
            'place_of_supply' => $this->place_of_supply,
            'subtotal' => $this->subtotal,
            'cgst' => $this->cgst,
            'sgst' => $this->sgst,
            'igst' => $this->igst,
            'retention_amount' => $this->retention_amount,
            'notes' => $this->notes,
            'items' => $this->whenLoaded('items'),
            'client_gstin' => $this->whenLoaded('client', fn () => $this->client?->gstin),
            'amount' => $this->amount,
            'total_paid' => $this->totalPaid(),
            'balance_due' => $this->balanceDue(),
            'due_date' => $this->due_date?->toDateString(),
            'status' => $this->status,
            'payments' => $this->whenLoaded('payments'),
        ];
    }
}
