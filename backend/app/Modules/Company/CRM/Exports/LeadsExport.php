<?php
namespace App\Modules\Company\CRM\Exports;

use App\Modules\Company\CRM\Models\Lead;
use Illuminate\Database\Eloquent\Builder;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class LeadsExport implements FromQuery, WithHeadings, WithMapping
{
    protected int $companyId;
    protected array $filters;

    public function __construct(int $companyId, array $filters = [])
    {
        $this->companyId = $companyId;
        $this->filters = $filters;
    }

    public function query(): Builder
    {
        $query = Lead::query()->with(['source', 'campaign', 'assignedTo']);

        if (!empty($this->filters['status'])) {
            $query->where('status', $this->filters['status']);
        }

        // ASSUMPTION: status_in / assignment / existing_client aren't real
        // columns on this table yet — remove or adjust once confirmed.
        if (!empty($this->filters['status_in'])) {
            $query->whereIn('status', explode(',', $this->filters['status_in']));
        }

        if (!empty($this->filters['assignment'])) {
            $this->filters['assignment'] === 'unassigned'
                ? $query->whereNull('assigned_to')
                : $query->whereNotNull('assigned_to');
        }

        if (!empty($this->filters['assigned_to'])) {
            $query->where('assigned_to', $this->filters['assigned_to']);
        }

        if (!empty($this->filters['source_id'])) {
            $query->where('source_id', $this->filters['source_id']);
        }

        if (!empty($this->filters['campaign_id'])) {
            $query->where('campaign_id', $this->filters['campaign_id']);
        }

        if (!empty($this->filters['search'])) {
            $search = $this->filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        return $query->orderByDesc('created_at');
    }

    public function headings(): array
    {
        return ['Lead Code', 'Name', 'Phone', 'Email', 'Inquiry Type', 'Status', 'Source', 'Campaign', 'Assigned To', 'Estimated Value', 'Created At'];
    }

    public function map($lead): array
    {
        return [
            $lead->lead_code,
            $lead->name,
            $lead->phone,
            $lead->email,
            $lead->inquiry_type,
            $lead->status,
            $lead->source?->name,
            $lead->campaign?->name,
            $lead->assignedTo?->name,
            $lead->estimated_value,
            $lead->created_at?->format('Y-m-d H:i'),
        ];
    }
}
