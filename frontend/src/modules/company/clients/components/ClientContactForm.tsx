import { useState, type FormEvent } from 'react';
import { Button } from '../../shared/components/ui';
import { useCreateClientContactMutation, useUpdateClientContactMutation } from '../api/clientApi';
import type { ClientContact, CreateClientContactPayload } from '../types/client.types';

interface ClientContactFormProps {
  clientId: number;
  contact?: ClientContact;
  onSaved: (contact: ClientContact) => void;
  onCancel?: () => void;
}

type FormState = CreateClientContactPayload;

function emptyForm(contact?: ClientContact): FormState {
  return {
    name: contact?.name ?? '',
    designation: contact?.designation ?? '',
    department: contact?.department ?? '',
    phone: contact?.phone ?? '',
    alternate_phone: contact?.alternate_phone ?? '',
    whatsapp_number: contact?.whatsapp_number ?? '',
    preferred_contact_method: contact?.preferred_contact_method ?? 'phone',
    email: contact?.email ?? '',
    notes: contact?.notes ?? '',
    is_primary: contact?.is_primary ?? false,
    status: contact?.status ?? 'active',
  };
}

const inputClass =
  'w-full rounded-md border border-[--line] px-3 py-2 text-[13.5px] text-[--ink] placeholder:text-[--steel]/60 focus:outline-none focus:ring-2 focus:ring-[--amber]/40 focus:border-[--amber]';

function Field({ label, children, span2 }: { label: string; children: React.ReactNode; span2?: boolean }) {
  return (
    <label className={`block ${span2 ? 'sm:col-span-2' : ''}`}>
      <span className="block text-[12px] font-medium text-[--steel] mb-1">{label}</span>
      {children}
    </label>
  );
}

export function ClientContactForm({ clientId, contact, onSaved, onCancel }: ClientContactFormProps) {
  const [form, setForm] = useState<FormState>(() => emptyForm(contact));
  const [createContact, { isLoading: isCreating }] = useCreateClientContactMutation();
  const [updateContact, { isLoading: isUpdating }] = useUpdateClientContactMutation();
  const [error, setError] = useState<string | null>(null);

  const isSaving = isCreating || isUpdating;

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const saved = contact
        ? await updateContact({ clientId, contactId: contact.id, data: form }).unwrap()
        : await createContact({ clientId, data: form }).unwrap();
      onSaved(saved);
    } catch {
      setError('Could not save this contact. Please check the fields and try again.');
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Name" span2>
          <input required className={inputClass} value={form.name} onChange={(e) => update('name', e.target.value)} />
        </Field>

        <Field label="Designation">
          <input
            className={inputClass}
            value={form.designation ?? ''}
            onChange={(e) => update('designation', e.target.value)}
          />
        </Field>

        <Field label="Department">
          <input
            className={inputClass}
            value={form.department ?? ''}
            onChange={(e) => update('department', e.target.value)}
          />
        </Field>

        <Field label="Phone">
          <input className={inputClass} value={form.phone ?? ''} onChange={(e) => update('phone', e.target.value)} />
        </Field>

        <Field label="Alternate phone">
          <input
            className={inputClass}
            value={form.alternate_phone ?? ''}
            onChange={(e) => update('alternate_phone', e.target.value)}
          />
        </Field>

        <Field label="WhatsApp number">
          <input
            className={inputClass}
            value={form.whatsapp_number ?? ''}
            onChange={(e) => update('whatsapp_number', e.target.value)}
          />
        </Field>

        <Field label="Email">
          <input
            type="email"
            className={inputClass}
            value={form.email ?? ''}
            onChange={(e) => update('email', e.target.value)}
          />
        </Field>

        <Field label="Preferred contact method">
          <select
            className={inputClass}
            value={form.preferred_contact_method ?? 'phone'}
            onChange={(e) => update('preferred_contact_method', e.target.value as FormState['preferred_contact_method'])}
          >
            <option value="phone">Phone</option>
            <option value="email">Email</option>
            <option value="whatsapp">WhatsApp</option>
          </select>
        </Field>

        <Field label="Status">
          <select
            className={inputClass}
            value={form.status}
            onChange={(e) => update('status', e.target.value as FormState['status'])}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>

        <label className="flex items-center gap-2 sm:col-span-2 text-[13px] text-[--ink]">
          <input
            type="checkbox"
            checked={form.is_primary}
            onChange={(e) => update('is_primary', e.target.checked)}
            className="rounded border-[--line]"
          />
          Primary contact for this client
        </label>

        <Field label="Notes" span2>
          <textarea className={inputClass} rows={3} value={form.notes ?? ''} onChange={(e) => update('notes', e.target.value)} />
        </Field>
      </div>

      {error && <p className="text-[13px] text-[--rust]">{error}</p>}

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-[--line]">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={isSaving}>
          {isSaving ? 'Saving…' : contact ? 'Save changes' : 'Add contact'}
        </Button>
      </div>
    </form>
  );
}