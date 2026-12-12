import { useEffect, useState } from 'react';

import { Button } from '../../shared/components/ui';

import {
  useCreateSiteVisitMutation,
  useUpdateSiteVisitMutation,
  type SiteVisit,
} from '../api/siteVisitApi';

interface LeadSiteVisitFormProps {
  leadId: number;
  /** Pass to edit an existing visit; omit to create a new one. */
  visit?: SiteVisit | null;
  onSaved: () => void;
  onCancel: () => void;
}

type FormState = {
  opportunity_id: string;
  visit_date: string;
  visit_time: string;
  location: string;
  site_address: string;
  assigned_to: string;
  contact_name: string;
  contact_phone: string;
  visit_type: string;
  status: string;
  purpose: string;
  site_observations: string;
  requirements: string;
  notes: string;
  site_area: string;
  site_area_unit: string;
  next_follow_up_date: string;
  follow_up_notes: string;
};

const emptyForm: FormState = {
  opportunity_id: '',
  visit_date: '',
  visit_time: '',
  location: '',
  site_address: '',
  assigned_to: '',
  contact_name: '',
  contact_phone: '',
  visit_type: '',
  status: 'scheduled',
  purpose: '',
  site_observations: '',
  requirements: '',
  notes: '',
  site_area: '',
  site_area_unit: '',
  next_follow_up_date: '',
  follow_up_notes: '',
};

export function LeadSiteVisitForm({ leadId, visit, onSaved, onCancel }: LeadSiteVisitFormProps) {
  const isEdit = !!visit;
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  const [createVisit, { isLoading: isCreating, error: createError }] = useCreateSiteVisitMutation();
  const [updateVisit, { isLoading: isUpdating, error: updateError }] = useUpdateSiteVisitMutation();

  useEffect(() => {
    if (visit) {
      setForm({
        opportunity_id: visit.opportunity_id != null ? String(visit.opportunity_id) : '',
        visit_date: visit.visit_date?.slice(0, 10) ?? '',
        visit_time: visit.visit_time ?? '',
        location: visit.location ?? '',
        site_address: visit.site_address ?? '',
        assigned_to: visit.assigned_to != null ? String(visit.assigned_to) : '',
        contact_name: visit.contact_name ?? '',
        contact_phone: visit.contact_phone ?? '',
        visit_type: visit.visit_type ?? '',
        status: visit.status ?? 'scheduled',
        purpose: visit.purpose ?? '',
        site_observations: visit.site_observations ?? '',
        requirements: visit.requirements ?? '',
        notes: visit.notes ?? '',
        site_area: visit.site_area != null ? String(visit.site_area) : '',
        site_area_unit: visit.site_area_unit ?? '',
        next_follow_up_date: visit.next_follow_up_date?.slice(0, 10) ?? '',
        follow_up_notes: visit.follow_up_notes ?? '',
      });
      setShowMoreDetails(true);
    } else {
      setForm(emptyForm);
    }
    setErrors({});
  }, [visit]);

  const isSaving = isCreating || isUpdating;
  const submitError = createError || updateError;

  const setField = (field: keyof FormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fieldErrors: typeof errors = {};
    if (!form.visit_date) fieldErrors.visit_date = 'Visit date is required.';
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    const payload = {
      opportunity_id: form.opportunity_id ? Number(form.opportunity_id) : undefined,
      visit_date: form.visit_date,
      visit_time: form.visit_time || undefined,
      location: form.location.trim() || undefined,
      site_address: form.site_address.trim() || undefined,
      assigned_to: form.assigned_to ? Number(form.assigned_to) : undefined,
      contact_name: form.contact_name.trim() || undefined,
      contact_phone: form.contact_phone.trim() || undefined,
      visit_type: form.visit_type.trim() || undefined,
      status: form.status.trim() || undefined,
      purpose: form.purpose.trim() || undefined,
      site_observations: form.site_observations.trim() || undefined,
      requirements: form.requirements.trim() || undefined,
      notes: form.notes.trim() || undefined,
      site_area: form.site_area ? Number(form.site_area) : undefined,
      site_area_unit: form.site_area_unit.trim() || undefined,
      next_follow_up_date: form.next_follow_up_date || undefined,
      follow_up_notes: form.follow_up_notes.trim() || undefined,
    };

    try {
      if (isEdit && visit) {
        await updateVisit({ id: visit.id, payload }).unwrap();
      } else {
        await createVisit({ lead_id: leadId, ...payload }).unwrap();
      }
      onSaved();
    } catch {
      // submitError below renders the failure
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[12.5px] font-medium text-[--steel]">Visit date</span>
          <input
            type="date"
            value={form.visit_date}
            onChange={setField('visit_date')}
            className={inputClass(!!errors.visit_date)}
          />
          {errors.visit_date && <span className="mt-1 block text-[11px] text-[--rust]">{errors.visit_date}</span>}
        </label>
        <label className="block">
          <span className="mb-1 block text-[12.5px] font-medium text-[--steel]">Visit time</span>
          <input type="time" value={form.visit_time} onChange={setField('visit_time')} className={inputClass(false)} />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[12.5px] font-medium text-[--steel]">
            Visit type <span className="font-normal text-[--steel]/60">(confirm real options)</span>
          </span>
          <input
            type="text"
            value={form.visit_type}
            onChange={setField('visit_type')}
            placeholder="e.g. initial, measurement"
            className={inputClass(false)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[12.5px] font-medium text-[--steel]">Status</span>
          <select value={form.status} onChange={setField('status')} className={inputClass(false)}>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="rescheduled">Rescheduled</option>
          </select>
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-[12.5px] font-medium text-[--steel]">Location</span>
        <input type="text" value={form.location} onChange={setField('location')} className={inputClass(false)} />
      </label>

      <label className="block">
        <span className="mb-1 block text-[12.5px] font-medium text-[--steel]">Purpose</span>
        <input type="text" value={form.purpose} onChange={setField('purpose')} className={inputClass(false)} />
      </label>

      <button
        type="button"
        onClick={() => setShowMoreDetails((s) => !s)}
        className="text-[12px] font-medium text-[--steel] hover:text-[--ink]"
      >
        {showMoreDetails ? '− Fewer details' : '+ More details'}
      </button>

      {showMoreDetails && (
        <div className="space-y-4 rounded-lg border border-[--line] p-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-[--steel]">Contact name</span>
              <input type="text" value={form.contact_name} onChange={setField('contact_name')} className={inputClass(false)} />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-[--steel]">Contact phone</span>
              <input type="text" value={form.contact_phone} onChange={setField('contact_phone')} className={inputClass(false)} />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-[--steel]">Site address</span>
            <textarea value={form.site_address} onChange={setField('site_address')} rows={2} className={inputClass(false)} />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-[--steel]">Site area</span>
              <input type="number" step="0.01" value={form.site_area} onChange={setField('site_area')} className={inputClass(false)} />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-[--steel]">
                Area unit <span className="font-normal text-[--steel]/60">(confirm real options)</span>
              </span>
              <input type="text" value={form.site_area_unit} onChange={setField('site_area_unit')} placeholder="e.g. sqft" className={inputClass(false)} />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-[--steel]">Site observations</span>
            <textarea value={form.site_observations} onChange={setField('site_observations')} rows={2} className={inputClass(false)} />
          </label>

          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-[--steel]">Requirements</span>
            <textarea value={form.requirements} onChange={setField('requirements')} rows={2} className={inputClass(false)} />
          </label>

          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-[--steel]">Notes</span>
            <textarea value={form.notes} onChange={setField('notes')} rows={2} className={inputClass(false)} />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-[--steel]">Next follow-up date</span>
              <input type="date" value={form.next_follow_up_date} onChange={setField('next_follow_up_date')} className={inputClass(false)} />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-[--steel]">
                Assigned to <span className="font-normal text-[--steel]/60">(user ID)</span>
              </span>
              <input type="number" value={form.assigned_to} onChange={setField('assigned_to')} className={inputClass(false)} />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-[--steel]">Follow-up notes</span>
            <textarea value={form.follow_up_notes} onChange={setField('follow_up_notes')} rows={2} className={inputClass(false)} />
          </label>

          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-[--steel]">Linked opportunity ID</span>
            <input
              type="number"
              value={form.opportunity_id}
              onChange={setField('opportunity_id')}
              className={inputClass(false)}
            />
          </label>
        </div>
      )}

      {submitError && (
        <p className="text-[12.5px] text-[--rust]">Couldn&apos;t save this site visit. Please try again.</p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={isSaving}>
          {isSaving ? 'Saving…' : isEdit ? 'Save changes' : 'Schedule site visit'}
        </Button>
      </div>
    </form>
  );
}

function inputClass(hasError: boolean) {
  return `w-full rounded-lg border px-3 py-2 text-[13.5px] focus:outline-none ${
    hasError ? 'border-[--rust] focus:border-[--rust]' : 'border-[--line] focus:border-[--steel]'
  }`;
}