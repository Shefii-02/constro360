<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\CRM\Models\Client;
use App\Modules\Company\CRM\Models\ClientAddress;
use App\Modules\Company\CRM\Models\ClientContact;
use App\Modules\Company\CRM\Models\ClientDocument;
use App\Modules\Company\CRM\Models\CommunicationLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Everything hanging off a client: status, delete, contacts, addresses, documents, communications, 360° overview. */
final class ClientRelationsController extends Controller
{
    /* -------------------------------------------------------- status / delete */

    public function setStatus(Request $request, Client $client): JsonResponse
    {
        $client->update($request->validate(['status' => ['required', 'in:active,inactive,blacklisted']]));

        return response()->json(['data' => ['id' => $client->id, 'status' => $client->status]]);
    }

    public function destroy(Client $client): JsonResponse
    {
        $open = DB::table('projects')->where('client_id', $client->id)->whereNull('deleted_at')->whereIn('status', ['planning', 'active', 'on_hold'])->count();
        $due = DB::table('invoices')->where('client_id', $client->id)->whereNull('deleted_at')->whereIn('status', ['sent', 'partially_paid', 'overdue'])->count();
        if ($open || $due) {
            throw ValidationException::withMessages(['client' => "Cannot delete: {$open} open project(s) and {$due} unpaid invoice(s) are linked. Mark the client inactive instead."]);
        }
        $client->delete();

        return response()->json(['message' => 'Client deleted.']);
    }

    /* ---------------------------------------------------------------- contacts */

    public function storeContact(Request $request, Client $client): JsonResponse
    {
        $data = $this->contactRules($request);
        $contact = DB::transaction(function () use ($client, $data) {
            if (! empty($data['is_primary'])) {
                $client->contacts()->update(['is_primary' => false]);
            }

            return $client->contacts()->create($data);
        });

        return response()->json(['data' => $contact], 201);
    }

    public function updateContact(Request $request, Client $client, int $contactId): JsonResponse
    {
        $contact = $client->contacts()->findOrFail($contactId);
        $data = $this->contactRules($request, true);
        DB::transaction(function () use ($client, $contact, $data) {
            if (! empty($data['is_primary'])) {
                $client->contacts()->where('id', '!=', $contact->id)->update(['is_primary' => false]);
            }
            $contact->update($data);
        });

        return response()->json(['data' => $contact->fresh()]);
    }

    public function destroyContact(Client $client, int $contactId): JsonResponse
    {
        ClientContact::where('client_id', $client->id)->findOrFail($contactId)->delete();

        return response()->json(['message' => 'Contact deleted.']);
    }

    private function contactRules(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'name' => [$req, 'string', 'max:150'],
            'designation' => ['nullable', 'string', 'max:100'], 'department' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'regex:'.\App\Support\Formats::PHONE], 'alternate_phone' => ['nullable', 'regex:'.\App\Support\Formats::PHONE],
            'whatsapp_number' => ['nullable', 'regex:'.\App\Support\Formats::PHONE], 'email' => ['nullable', 'email', 'max:150'],
            'preferred_contact_method' => ['nullable', 'in:phone,email,whatsapp,sms'],
            'notes' => ['nullable', 'string'], 'is_primary' => ['sometimes', 'boolean'], 'status' => ['sometimes', 'in:active,inactive'],
        ]);
    }

    /* --------------------------------------------------------------- addresses */

    public function addresses(Client $client): JsonResponse
    {
        return response()->json(['data' => $client->addresses()->orderByDesc('is_primary')->orderBy('id')->get()]);
    }

    public function storeAddress(Request $request, Client $client): JsonResponse
    {
        $data = $this->addressRules($request);
        $address = DB::transaction(function () use ($client, $data) {
            if (! empty($data['is_primary'])) {
                $client->addresses()->update(['is_primary' => false]);
            }

            return $client->addresses()->create($data);
        });

        return response()->json(['data' => $address], 201);
    }

    public function updateAddress(Request $request, Client $client, int $addressId): JsonResponse
    {
        $address = $client->addresses()->findOrFail($addressId);
        $data = $this->addressRules($request, true);
        DB::transaction(function () use ($client, $address, $data) {
            if (! empty($data['is_primary'])) {
                $client->addresses()->where('id', '!=', $address->id)->update(['is_primary' => false]);
            }
            $address->update($data);
        });

        return response()->json(['data' => $address->fresh()]);
    }

    public function destroyAddress(Client $client, int $addressId): JsonResponse
    {
        ClientAddress::where('client_id', $client->id)->findOrFail($addressId)->delete();

        return response()->json(['message' => 'Address deleted.']);
    }

    private function addressRules(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'type' => ['sometimes', 'in:billing,shipping,registered,site,other'],
            'label' => ['nullable', 'string', 'max:100'], 'line1' => [$req, 'string', 'max:255'], 'line2' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:100'], 'state' => ['nullable', 'string', 'max:100'],
            'pincode' => ['nullable', 'string', 'max:12'], 'country' => ['nullable', 'string', 'max:100'],
            'gstin' => ['nullable', 'regex:'.\App\Support\Formats::GSTIN], 'is_primary' => ['sometimes', 'boolean'],
        ]);
    }

    /* --------------------------------------------------------------- documents */

    public function documents(Client $client): JsonResponse
    {
        $users = DB::table('users')->pluck('name', 'id');

        return response()->json(['data' => $client->documents()->latest('id')->get()->map(fn (ClientDocument $d) => [
            'id' => $d->id, 'doc_type' => $d->doc_type, 'name' => $d->name ?? $d->file_name, 'file_name' => $d->file_name,
            'mime_type' => $d->mime_type, 'file_size' => $d->file_size, 'description' => $d->description,
            'uploaded_by' => $users[$d->uploaded_by] ?? null, 'created_at' => $d->created_at?->toIso8601String(),
        ])]);
    }

    public function storeDocument(Request $request, Client $client): JsonResponse
    {
        $data = $request->validate([
            'file' => ['required', 'file', 'max:20480'],
            'doc_type' => ['required', 'string', 'max:60'],
            'name' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
        ]);
        $file = $request->file('file');
        $path = $file->store("client-documents/{$client->id}");

        $doc = $client->documents()->create([
            'doc_type' => $data['doc_type'], 'name' => $data['name'] ?? $file->getClientOriginalName(),
            'file_url' => $path, 'file_name' => $file->getClientOriginalName(), 'mime_type' => $file->getClientMimeType(),
            'file_size' => $file->getSize(), 'description' => $data['description'] ?? null, 'uploaded_by' => $request->user()->id,
        ]);

        return response()->json(['data' => $doc], 201);
    }

    public function downloadDocument(Client $client, int $documentId): StreamedResponse
    {
        $doc = $client->documents()->findOrFail($documentId);
        abort_unless($doc->file_url && Storage::exists($doc->file_url), 404, 'File not found.');

        return Storage::download($doc->file_url, $doc->file_name ?? basename($doc->file_url));
    }

    public function destroyDocument(Client $client, int $documentId): JsonResponse
    {
        $client->documents()->findOrFail($documentId)->delete();

        return response()->json(['message' => 'Document deleted.']);
    }

    /* ---------------------------------------------------------- communications */

    public function communications(Client $client): JsonResponse
    {
        $users = DB::table('users')->pluck('name', 'id');

        return response()->json(['data' => CommunicationLog::query()
            ->where('subject_type', 'client')->where('subject_id', $client->id)->orderByDesc('logged_at')->limit(200)->get()
            ->map(fn ($c) => [
                'id' => $c->id, 'channel' => $c->channel, 'direction' => $c->direction, 'summary' => $c->summary,
                'duration_seconds' => $c->duration_seconds, 'logged_by' => $users[$c->logged_by] ?? null,
                'logged_at' => $c->logged_at?->toIso8601String(),
            ])]);
    }

    public function logCommunication(Request $request, Client $client): JsonResponse
    {
        $data = $request->validate([
            'channel' => ['required', 'in:call,email,whatsapp,sms,meeting,site_visit,other'],
            'direction' => ['required', 'in:inbound,outbound'],
            'summary' => ['required', 'string'],
            'duration_seconds' => ['nullable', 'integer', 'min:0'],
            'logged_at' => ['nullable', 'date'],
        ]);
        $log = CommunicationLog::create($data + [
            'subject_type' => 'client', 'subject_id' => $client->id,
            'logged_by' => $request->user()->id, 'logged_at' => $data['logged_at'] ?? now(),
        ]);

        return response()->json(['data' => $log], 201);
    }

    public function destroyCommunication(Client $client, int $logId): JsonResponse
    {
        CommunicationLog::where('subject_type', 'client')->where('subject_id', $client->id)->findOrFail($logId)->delete();

        return response()->json(['message' => 'Entry deleted.']);
    }

    /* ---------------------------------------------------------------- overview */

    /** One call for the whole client 360° view: KPIs, projects, opportunities, BOQs/estimates, invoices, payments, timeline. */
    public function overview(Client $client): JsonResponse
    {
        $cid = $client->id;
        $live = fn (string $t) => DB::table($t)->whereNull('deleted_at');

        $projects = $live('projects')->where('client_id', $cid)->orderByDesc('id')->get(['id', 'project_code', 'name', 'status', 'start_date', 'end_date', 'site_address']);
        $projectIds = $projects->pluck('id');

        $invoices = $live('invoices')->where('client_id', $cid)->orderByDesc('invoice_date')->get(['id', 'project_id', 'invoice_number', 'invoice_date', 'due_date', 'amount', 'status']);
        $payments = DB::table('payments_received as p')->join('invoices as i', 'i.id', '=', 'p.invoice_id')
            ->whereNull('p.deleted_at')->where('i.client_id', $cid)->orderByDesc('p.received_date')
            ->get(['p.id', 'p.invoice_id', 'i.invoice_number', 'p.amount', 'p.received_date', 'p.mode', 'p.reference_no']);
        $paidBy = $payments->groupBy('invoice_id')->map->sum('amount');
        $projectNames = $projects->pluck('name', 'id');

        $invoiceRows = $invoices->map(function ($i) use ($paidBy, $projectNames) {
            $paid = (float) ($paidBy[$i->id] ?? 0);
            $late = $i->due_date && $i->due_date < now()->toDateString() && ! in_array($i->status, ['paid', 'draft'], true);

            return (array) $i + ['project' => $projectNames[$i->project_id] ?? null, 'paid' => $paid, 'balance' => round((float) $i->amount - $paid, 2), 'overdue' => $late];
        });
        $billable = $invoiceRows->where('status', '!=', 'draft');

        $opps = $live('opportunities')->where('client_id', $cid)->orderByDesc('id')
            ->get(['id', 'lead_id', 'opportunity_number', 'title', 'project_type', 'location', 'estimated_value', 'expected_start_date', 'status', 'stage', 'probability']);
        $leadIds = $opps->pluck('lead_id')->filter();

        $boqs = $live('boqs')->where(fn ($q) => $q->whereIn('project_id', $projectIds)->orWhereIn('lead_id', $leadIds))->orderByDesc('id')
            ->get(['id', 'project_id', 'lead_id', 'boq_code', 'version', 'status']);
        $est = $live('estimates')->whereIn('boq_id', $boqs->pluck('id'))->orderByDesc('version')
            ->get(['id', 'boq_id', 'estimate_number', 'version', 'status', 'total_cost', 'selling_price']);
        $boqRows = $boqs->map(fn ($b) => (array) $b + [
            'project' => $projectNames[$b->project_id] ?? null,
            'estimates' => $est->where('boq_id', $b->id)->values(),
        ]);

        $proposals = $leadIds->isEmpty() ? collect() : $live('proposals')->whereIn('lead_id', $leadIds)->orderByDesc('id')
            ->get(['id', 'lead_id', 'proposal_code', 'version', 'status', 'created_at']);

        $comms = CommunicationLog::where('subject_type', 'client')->where('subject_id', $cid)->orderByDesc('logged_at')->limit(10)->get();

        $timeline = collect()
            ->merge($comms->map(fn ($c) => ['type' => 'communication', 'title' => ucfirst($c->channel).' · '.$c->direction, 'detail' => $c->summary, 'at' => $c->logged_at?->toIso8601String()]))
            ->merge($invoices->take(10)->map(fn ($i) => ['type' => 'invoice', 'title' => "Invoice {$i->invoice_number}", 'detail' => '₹'.number_format((float) $i->amount).' · '.$i->status, 'at' => $i->invoice_date]))
            ->merge($payments->take(10)->map(fn ($p) => ['type' => 'payment', 'title' => 'Payment received', 'detail' => '₹'.number_format((float) $p->amount).' · '.$p->invoice_number, 'at' => $p->received_date]))
            ->merge($opps->take(10)->map(fn ($o) => ['type' => 'opportunity', 'title' => "Opportunity {$o->opportunity_number}", 'detail' => $o->title.' · '.$o->status, 'at' => null]))
            ->filter(fn ($e) => $e['at'])->sortByDesc('at')->take(15)->values();

        return response()->json(['data' => [
            'kpis' => [
                'projects' => $projects->count(),
                'active_projects' => $projects->where('status', 'active')->count(),
                'open_opportunities' => $opps->where('status', 'open')->count(),
                'open_opportunity_value' => (float) $opps->where('status', 'open')->sum('estimated_value'),
                'won_value' => (float) $opps->where('status', 'won')->sum('estimated_value'),
                'invoiced' => (float) $billable->sum('amount'),
                'collected' => (float) $payments->sum('amount'),
                'outstanding' => round((float) $billable->whereIn('status', ['sent', 'partially_paid', 'overdue'])->sum('balance'), 2),
                'overdue_invoices' => $invoiceRows->where('overdue', true)->count(),
                'documents' => $client->documents()->count(),
                'communications' => CommunicationLog::where('subject_type', 'client')->where('subject_id', $cid)->count(),
                'contacts' => $client->contacts()->count(),
            ],
            'projects' => $projects, 'opportunities' => $opps, 'boqs' => $boqRows, 'proposals' => $proposals,
            'invoices' => $invoiceRows->values(), 'payments' => $payments, 'timeline' => $timeline,
        ]]);
    }
}
