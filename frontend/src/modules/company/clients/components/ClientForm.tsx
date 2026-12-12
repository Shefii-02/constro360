import { useState, type FormEvent } from 'react';
import { Button } from '../../shared/components/ui';
import { useCreateClientMutation, useUpdateClientMutation } from '../api/clientApi';
import type { Client, CreateClientPayload } from '../types/client.types';

interface ClientFormProps {
  /** Pass an existing client to edit it; omit to create a new one. */
  client?: Client;
  onSaved: (client: Client) => void;
  onCancel?: () => void;
}

type FormState = CreateClientPayload;

function emptyForm(client?: Client): FormState {
  return {
    name: client?.name ?? '',
    type: client?.type ?? 'individual',
    company_name: client?.company_name ?? '',
    email: client?.email ?? '',
    phone: client?.phone ?? '',
    website: client?.website ?? '',
    industry: client?.industry ?? '',
    source: client?.source ?? '',
    gstin: client?.gstin ?? '',
    pan: client?.pan ?? '',
    tax_type: client?.tax_type ?? '',
    tax_number: client?.tax_number ?? '',
    notes: client?.notes ?? '',
    billing_address: client?.billing_address ?? '',
    status: client?.status ?? 'active',
  };
}

function Field({ label, children, span2 }: { label: string; children: React.ReactNode; span2?: boolean }) {
  return (
    <label className={`block ${span2 ? 'sm:col-span-2' : ''}`}>
      <span className="block text-[12px] font-medium text-[--steel] mb-1">{label}</span>
      {children}
    </label>
  );
}

const inputClass =
  'w-full rounded-md border border-[--line] px-3 py-2 text-[13.5px] text-[--ink] placeholder:text-[--steel]/60 focus:outline-none focus:ring-2 focus:ring-[--amber]/40 focus:border-[--amber]';

export function ClientForm({ client, onSaved, onCancel }: ClientFormProps) {
  const [form, setForm] = useState<FormState>(() => emptyForm(client));
  const [createClient, { isLoading: isCreating }] = useCreateClientMutation();
  const [updateClient, { isLoading: isUpdating }] = useUpdateClientMutation();
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(client);
  const isSaving = isCreating || isUpdating;

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === '' ? null : v])) as unknown as FormState;
      const saved = client
        ? await updateClient({ id: client.id, data: payload }).unwrap()
        : await createClient(payload).unwrap();
      onSaved(saved);
    } catch (err) {
      const e = err as { data?: { message?: string; errors?: Record<string, string[]> } };
      const first = e.data?.errors ? Object.values(e.data.errors)[0]?.[0] : undefined;
      setError(first ?? e.data?.message ?? 'Could not save the client. Please check the fields and try again.');
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Client type">
          <select
            className={inputClass}
            value={form.type}
            onChange={(e) => update('type', e.target.value as FormState['type'])}
          >
            <option value="individual">Individual</option>
            <option value="corporate">Corporate</option>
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
            <option value="blacklisted">Blacklisted</option>
          </select>
        </Field>

        <Field label="Name" span2>
          <input
            required
            className={inputClass}
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            placeholder="Client name"
          />
        </Field>

        <Field label="Company name" span2>
          <input className={inputClass} value={form.company_name ?? ''} onChange={(e) => update('company_name', e.target.value)} />
        </Field>

        <Field label="Email">
          <input type="email" className={inputClass} value={form.email ?? ''} onChange={(e) => update('email', e.target.value)} />
        </Field>

        <Field label="Phone">
          <input className={inputClass} value={form.phone ?? ''} onChange={(e) => update('phone', e.target.value)} />
        </Field>

        <Field label="Website">
          <input className={inputClass} value={form.website ?? ''} onChange={(e) => update('website', e.target.value)} />
        </Field>

        <Field label="Industry">
          <input className={inputClass} value={form.industry ?? ''} onChange={(e) => update('industry', e.target.value)} placeholder="Real estate, Infra…" />
        </Field>

        <Field label="Source">
          <input className={inputClass} value={form.source ?? ''} onChange={(e) => update('source', e.target.value)} placeholder="Referral, website…" />
        </Field>

        <Field label="Tax type / number">
          <div className="flex gap-2">
            <input className={inputClass} value={form.tax_type ?? ''} onChange={(e) => update('tax_type', e.target.value)} placeholder="GST / VAT" />
            <input className={inputClass} value={form.tax_number ?? ''} onChange={(e) => update('tax_number', e.target.value)} placeholder="Number" />
          </div>
        </Field>

        <Field label="GSTIN">
          <input className={inputClass} value={form.gstin ?? ''} onChange={(e) => update('gstin', e.target.value)} />
        </Field>

        <Field label="PAN">
          <input className={inputClass} value={form.pan ?? ''} onChange={(e) => update('pan', e.target.value)} />
        </Field>

        <Field label="Billing address" span2>
          <textarea
            required
            className={inputClass}
            rows={2}
            value={form.billing_address ?? ''}
            onChange={(e) => update('billing_address', e.target.value)}
          />
        </Field>

        <Field label="Notes" span2>
          <textarea className={inputClass} rows={2} value={form.notes ?? ''} onChange={(e) => update('notes', e.target.value)} />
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
          {isSaving ? 'Saving…' : isEditing ? 'Save changes' : 'Create client'}
        </Button>
      </div>
    </form>
  );
}
