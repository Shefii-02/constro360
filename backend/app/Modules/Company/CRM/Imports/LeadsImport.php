<?php
namespace App\Modules\Company\CRM\Imports;

use App\Models\User;
use App\Modules\Company\CRM\Models\Campaign;
use App\Modules\Company\CRM\Models\Lead;
use App\Modules\Company\CRM\Models\LeadSource;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

/**
 * Row-by-row import so each failure gets its own reason instead of
 * aborting the whole file. Rows are independent — one bad row never
 * rolls back the ones that succeeded.
 */
class LeadsImport implements ToCollection, WithHeadingRow
{
    protected int $companyId;

    /** @var array<int, array{row:int, reason:string, data:array}> */
    public array $errors = [];

    /** @var \Illuminate\Support\Collection<int, Lead> */
    public Collection $created;

    /** @var array<int, array{row:int, phone:string, existing_lead_code:string}> */
    public array $skipped = [];

    /** @var array<int, array{row:int, name:string}> Staff name in the CSV didn't match anyone — lead was still created, just unassigned. */
    public array $unassignedWarnings = [];

    public array $createdSources = [];
    public array $createdCampaigns = [];

    public function __construct(int $companyId)
    {
        $this->companyId = $companyId;
        $this->created = collect();
    }

    public function collection(Collection $rows): void
    {
        $sources = LeadSource::get()->keyBy(fn ($s) => strtolower($s->name));
        $campaigns = Campaign::get()->keyBy(fn ($c) => strtolower($c->name));
        $staff = User::get()->keyBy(fn ($u) => strtolower($u->name));

        $existingPhones = Lead::pluck('lead_code', 'phone');

        $validStatuses = ['new', 'contacted', 'qualified', 'proposal_sent', 'won', 'lost'];
        $validInquiryTypes = ['residential', 'commercial', 'industrial', 'renovation'];

        foreach ($rows as $index => $row) {
            $rowNumber = $index + 2;
            $data = $row->toArray();

            $validator = Validator::make($data, [
                'name' => 'required|string|max:255',
                'phone' => 'required|max:20',
                'email' => 'nullable|email|max:255',
                'inquiry_type' => 'nullable|string',
                'status' => 'nullable|string|in:' . implode(',', $validStatuses),
                'estimated_value' => 'nullable|numeric|min:0',
            ]);

            if ($validator->fails()) {
                $this->errors[] = [
                    'row' => $rowNumber,
                    'reason' => $validator->errors()->first(),
                    'data' => $data,
                ];
                continue;
            }

            $phone = trim($data['phone']);

            if ($existingPhones->has($phone)) {
                $this->skipped[] = [
                    'row' => $rowNumber,
                    'phone' => $phone,
                    'existing_lead_code' => $existingPhones->get($phone),
                ];
                continue;
            }

            $sourceId = null;
            if (!empty($data['source'])) {
                $name = trim($data['source']);
                $key = strtolower($name);
                $match = $sources->get($key);

                if (!$match) {
                    $match = LeadSource::create([
                        'name' => $name,
                        'is_active' => 1,
                    ]);
                    $sources->put($key, $match);
                    $this->createdSources[] = $name;
                }
                $sourceId = $match->id;
            }

            $campaignId = null;
            if (!empty($data['campaign'])) {
                $name = trim($data['campaign']);
                $key = strtolower($name);
                $match = $campaigns->get($key);

                if (!$match) {
                    $match = Campaign::create([
                        'company_id' => $this->companyId,
                        'name' => $name,
                        'status' => 'active',
                    ]);
                    $campaigns->put($key, $match);
                    $this->createdCampaigns[] = $name;
                }
                $campaignId = $match->id;
            }

            // Staff: soft-resolve now, same as source/campaign used to be
            // before those became auto-create. Unlike source/campaign we
            // don't fabricate a User record here — an unresolved name just
            // leaves the lead unassigned, and gets logged so it's visible
            // in the import result rather than silently dropped.
            $assignedTo = null;
            if (!empty($data['assigned_to'])) {
                $match = $staff->get(strtolower(trim($data['assigned_to'])));
                if ($match) {
                    $assignedTo = $match->id;
                } else {
                    $this->unassignedWarnings[] = [
                        'row' => $rowNumber,
                        'name' => trim($data['assigned_to']),
                    ];
                }
            }

            try {
                $lead = Lead::create([
                    'lead_code' => Lead::generateLeadCode($this->companyId),
                    'name' => $data['name'],
                    'phone' => $phone,
                    'email' => $data['email'] ?? null,
                    'source_id' => $sourceId,
                    'campaign_id' => $campaignId,
                    'inquiry_type' => $data['inquiry_type'] ?? 'other',
                    'status' => $data['status'] ?? 'new',
                    'assigned_to' => $assignedTo,
                    'estimated_value' => $data['estimated_value'] ?? null,
                    'notes' => $data['notes'] ?? null,
                ]);

                $this->created->push($lead->load(['source', 'campaign', 'assignedTo']));
                $existingPhones->put($phone, $lead->lead_code);
            } catch (\Throwable $e) {
                $this->errors[] = [
                    'row' => $rowNumber,
                    'reason' => 'Could not save this row: ' . $e->getMessage(),
                    'data' => $data,
                ];
            }
        }
    }
}
