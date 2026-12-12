import { useState, type FormEvent } from 'react';
import { useCreateLeadMutation, useGetLeadSourcesQuery, useGetCampaignsQuery, useUpdateLeadMutation } from '../api/leadApi';
import { useLeadPermissions } from '../hooks/useLeadPermissions';
import type { StaffOption, CreateLeadPayload, InquiryType, Lead } from '../types/lead.types';

const INQUIRY_TYPES: InquiryType[] = ['residential', 'commercial', 'industrial', 'renovation','other'];

/**
 * New Lead form. Fields for Source and Campaign only render (and only get
 * queried at all) when the respective feature is enabled — mirrors the
 * "Form: New Lead" spec from the CRM module plan: gated fields are absent,
 * not disabled.
 */
interface LeadFormProps {
  lead?: Lead;
  staffOptions?: StaffOption[];
  onSaved?: () => void;
  onCreated?: () => void;
}

export function LeadForm({ lead, staffOptions = [], onSaved, onCreated }: LeadFormProps) {
  const { canSeeLeadSource, canSeeCampaign } = useLeadPermissions();
  const [createLead, { isLoading, error }] = useCreateLeadMutation();
  const [updateLead, { isLoading: isUpdating, error: updateError }] = useUpdateLeadMutation();

  // skip: true avoids calling gated endpoints the user can't access at all,
  // instead of firing the request and eating a guaranteed 403.
  const { data: sources } = useGetLeadSourcesQuery(undefined, { skip: !canSeeLeadSource });
  const { data: campaigns } = useGetCampaignsQuery(undefined, { skip: !canSeeCampaign });

  const [form, setForm] = useState<CreateLeadPayload>({
    name: lead?.name ?? '',
    phone: lead?.phone ?? '',
    email: lead?.email ?? '',
    source_id: lead?.source?.id,
    campaign_id: lead?.campaign?.id,
    inquiry_type: lead?.inquiry_type ?? 'residential',
    estimated_value: lead?.estimated_value ? Number(lead.estimated_value) : undefined,
    assigned_to: lead?.assigned_to?.id ?? undefined,
    assigned_employee_id: lead?.assigned_to?.key?.startsWith('e:') ? Number(lead.assigned_to.key.slice(2)) : undefined,
    notes: lead?.notes ?? '',
  });

  const update = <K extends keyof CreateLeadPayload>(key: K, value: CreateLeadPayload[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // When the staff picker is shown, send both fields so "Unassigned" really clears the assignee.
    const payload: CreateLeadPayload = staffOptions.length
      ? { ...form, assigned_to: form.assigned_to ?? null, assigned_employee_id: form.assigned_employee_id ?? null }
      : form;
    if (lead) {
      await updateLead({ id: lead.id, data: payload }).unwrap();
    } else {
      await createLead(payload).unwrap();
      onCreated?.();
    }
    onSaved?.();
  }

  const saving = isLoading || isUpdating;
  const submitError = error || updateError;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-md bg-white border border-[--line] rounded-xl p-5 blueprint-card">
      <div>
        <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Name *</label>
        <input
          required
          maxLength={100}
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
          className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Phone *</label>
        <input
          required
          pattern="[0-9]{10}"
          title="10-digit phone number"
          value={form.phone}
          onChange={(e) => update('phone', e.target.value)}
          className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Email</label>
        <input
          type="email"
          value={form.email ?? ''}
          onChange={(e) => update('email', e.target.value)}
          className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow"
        />
      </div>

      {canSeeLeadSource && (
        <div>
          <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Lead Source</label>
          <select
            value={form.source_id ?? ''}
            onChange={(e) => update('source_id', e.target.value ? Number(e.target.value) : undefined)}
            className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow"
          >
            <option value="">— Select —</option>
            {sources?.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      )}

      {canSeeCampaign && (
        <div>
          <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Campaign</label>
          <select
            value={form.campaign_id ?? ''}
            onChange={(e) => update('campaign_id', e.target.value ? Number(e.target.value) : undefined)}
            className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow"
          >
            <option value="">— Select —</option>
            {campaigns?.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      )}

      {staffOptions.length > 0 && (
        <div>
          <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Assign To</label>
          <select
            value={form.assigned_employee_id ? `e:${form.assigned_employee_id}` : form.assigned_to ? `u:${form.assigned_to}` : ''}
            onChange={(e) => {
              const [kind, id] = e.target.value ? e.target.value.split(':') : [null, ''];
              setForm((f) => ({
                ...f,
                assigned_to: kind === 'u' ? Number(id) : undefined,
                assigned_employee_id: kind === 'e' ? Number(id) : undefined,
              }));
            }}
            className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow"
          >
            <option value="">Unassigned</option>
            {staffOptions.map((staff) => (
              <option key={staff.key} value={staff.key}>{staff.name}</option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Inquiry Type *</label>
        <select
          required
          value={form.inquiry_type}
          onChange={(e) => update('inquiry_type', e.target.value as InquiryType)}
          className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow"
        >
          {INQUIRY_TYPES.map((t) => (
            <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Estimated Value</label>
        <input
          type="number"
          min={0}
          value={form.estimated_value ?? ''}
          onChange={(e) => update('estimated_value', e.target.value ? Number(e.target.value) : undefined)}
          className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Notes</label>
        <textarea
          maxLength={2000}
          value={form.notes ?? ''}
          onChange={(e) => update('notes', e.target.value)}
          className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow"
          rows={3}
        />
      </div>

      {submitError && (
        <p className="text-sm text-[--rust]">
          {(submitError as any)?.data?.message ?? 'Could not save lead.'}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="bg-[--navy] hover:bg-[--navy-deep] text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors"
      >
        {saving ? 'Saving…' : lead ? 'Save Lead' : 'Create Lead'}
      </button>
    </form>
  );
}
