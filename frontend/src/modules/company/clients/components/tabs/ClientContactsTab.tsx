import { useState } from 'react';
import { Badge, Button } from '../../../shared/components/ui';
import { Drawer } from '../../../shared/components/ui/drawer';
import { runWithToast } from '../../../finance/components/shared';
import { useDeleteClientContactMutation, useUpdateClientContactMutation } from '../../api/clientApi';
import { ClientContactForm } from '../ClientContactForm';
import type { ClientContact } from '../../types/client.types';

interface ClientContactsTabProps {
  clientId: number;
  contacts: ClientContact[];
  canManage: boolean;
}

export function ClientContactsTab({ clientId, contacts, canManage }: ClientContactsTabProps) {
  const [editing, setEditing] = useState<ClientContact | 'new' | null>(null);
  const [remove] = useDeleteClientContactMutation();
  const [update] = useUpdateClientContactMutation();

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[13.5px] font-semibold text-[--ink]">Contacts ({contacts.length})</h3>
        {canManage && <Button onClick={() => setEditing('new')}>+ Add contact</Button>}
      </div>

      {contacts.length === 0 && <p className="text-[13px] text-[--steel]">No contacts added yet.</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        {contacts.map((c) => (
          <div key={c.id} className="border border-[--line] rounded-lg p-4 bg-white">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[13.5px] font-semibold text-[--ink] truncate">{c.name}</span>
                  {c.is_primary && <Badge tone="amber">Primary</Badge>}
                  {c.status === 'inactive' && <Badge tone="neutral">Inactive</Badge>}
                </div>
                <p className="text-[12.5px] text-[--steel] mt-0.5">{[c.designation, c.department].filter(Boolean).join(' · ')}</p>
              </div>
            </div>
            <div className="mt-3 space-y-1 text-[12.5px] text-[--steel]">
              {c.phone && <p>Phone: <a className="text-[--navy]" href={`tel:${c.phone}`}>{c.phone}</a></p>}
              {c.alternate_phone && <p>Alt: {c.alternate_phone}</p>}
              {c.whatsapp_number && <p>WhatsApp: <a className="text-[--navy]" target="_blank" rel="noreferrer" href={`https://wa.me/${c.whatsapp_number.replace(/\D/g, '')}`}>{c.whatsapp_number}</a></p>}
              {c.email && <p>Email: <a className="text-[--navy]" href={`mailto:${c.email}`}>{c.email}</a></p>}
              {c.preferred_contact_method && <p>Prefers: {c.preferred_contact_method}</p>}
              {c.notes && <p className="text-[--ink]">{c.notes}</p>}
            </div>
            {canManage && (
              <div className="mt-3 pt-3 border-t border-[--line] flex gap-4 text-xs">
                <button className="text-[--navy] font-medium" onClick={() => setEditing(c)}>Edit</button>
                {!c.is_primary && <button className="text-[--navy] font-medium" onClick={() => runWithToast(() => update({ clientId, contactId: c.id, data: { name: c.name, is_primary: true } }).unwrap(), 'Primary contact updated')}>Make primary</button>}
                <button className="text-[--rust] font-medium" onClick={() => { if (confirm(`Delete ${c.name}?`)) runWithToast(() => remove({ clientId, contactId: c.id }).unwrap(), 'Contact deleted'); }}>Delete</button>
              </div>
            )}
          </div>
        ))}
      </div>

      <Drawer open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add contact' : 'Edit contact'} widthClassName="w-full sm:w-[520px]">
        {editing !== null && (
          <ClientContactForm clientId={clientId} contact={editing === 'new' ? undefined : editing} onSaved={() => setEditing(null)} onCancel={() => setEditing(null)} />
        )}
      </Drawer>
    </div>
  );
}
