import { useState } from 'react';
import { Button } from '../../../shared/components/ui';
import { Drawer } from '../../../shared/components/ui/drawer';
import { ClientForm } from '../ClientForm';
import type { Client } from '../../types/client.types';

interface ClientBasicInfoTabProps {
  client: Client;
  canEdit: boolean;
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="py-2.5 flex items-start justify-between gap-4">
      <span className="text-[12.5px] text-[--steel]">{label}</span>
      <span className="text-[13.5px] text-[--ink] text-right whitespace-pre-line">{value || '—'}</span>
    </div>
  );
}

export function ClientBasicInfoTab({ client, canEdit }: ClientBasicInfoTabProps) {
  const [editing, setEditing] = useState(false);
  const fmt = (d?: string | null) => (d ? new Date(d).toLocaleString() : null);

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[13.5px] font-semibold text-[--ink]">Basic Information</h3>
        {canEdit && <Button variant="secondary" onClick={() => setEditing(true)}>Edit</Button>}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="border border-[--line] rounded-lg px-4 divide-y divide-[--line] bg-white">
          <Row label="Client code" value={client.client_code} />
          <Row label="Name" value={client.name} />
          <Row label="Company" value={client.company_name} />
          <Row label="Client type" value={client.type} />
          <Row label="Industry" value={client.industry} />
          <Row label="Source" value={client.source} />
          <Row label="Status" value={client.status} />
        </div>
        <div className="border border-[--line] rounded-lg px-4 divide-y divide-[--line] bg-white">
          <Row label="Email" value={client.email} />
          <Row label="Phone" value={client.phone} />
          <Row label="Website" value={client.website} />
          <Row label="GSTIN" value={client.gstin} />
          <Row label="PAN" value={client.pan} />
          <Row label="Tax" value={[client.tax_type, client.tax_number].filter(Boolean).join(' · ')} />
          <Row label="Billing address" value={client.billing_address} />
        </div>
      </div>

      {client.notes && (
        <div className="mt-4 border border-[--line] rounded-lg px-4 py-3 bg-white">
          <p className="text-[12.5px] text-[--steel] mb-1">Notes</p>
          <p className="text-[13.5px] text-[--ink] whitespace-pre-line">{client.notes}</p>
        </div>
      )}
      <p className="mt-3 text-[11.5px] text-[--steel]">Created {fmt(client.created_at) ?? '—'} · Updated {fmt(client.updated_at) ?? '—'}</p>

      <Drawer open={editing} onClose={() => setEditing(false)} title="Edit client" description="Update this client's information." widthClassName="w-full sm:w-[560px]">
        <ClientForm client={client} onSaved={() => setEditing(false)} onCancel={() => setEditing(false)} />
      </Drawer>
    </div>
  );
}
