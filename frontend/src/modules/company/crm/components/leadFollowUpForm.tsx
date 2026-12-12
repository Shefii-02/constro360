import { useEffect, useState } from 'react';

import { Button } from '../../shared/components/ui';

import {
  useCreateLeadFollowUpMutation,
  useUpdateLeadFollowUpMutation,
  type LeadFollowUp,
  type LeadFollowUpType,
} from '../api/leadFollowUpApi';

interface LeadFollowUpFormProps {
  leadId: number;
  /** Pass to edit an existing follow-up; omit to create a new one. */
  followUp?: LeadFollowUp | null;
  onSaved: () => void;
  onCancel: () => void;
}

type FormState = {
  type: LeadFollowUpType;
  subject: string;
  notes: string;
  scheduled_at: string;
  assigned_to: string;
  reminder_enabled: boolean;
  reminder_at: string;
};

const emptyForm: FormState = {
  type: 'call',
  subject: '',
  notes: '',
  scheduled_at: '',
  assigned_to: '',
  reminder_enabled: false,
  reminder_at: '',
};

// datetime-local inputs want "YYYY-MM-DDTHH:mm", not a full ISO string
function toLocalInput(value: string | null | undefined) {
  if (!value) return '';
  return value.slice(0, 16);
}

export function LeadFollowUpForm({ leadId, followUp, onSaved, onCancel }: LeadFollowUpFormProps) {
  const isEdit = !!followUp;
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const [createFollowUp, { isLoading: isCreating, error: createError }] =
    useCreateLeadFollowUpMutation();
  const [updateFollowUp, { isLoading: isUpdating, error: updateError }] =
    useUpdateLeadFollowUpMutation();

  useEffect(() => {
    if (followUp) {
      setForm({
        type: followUp.type,
        subject: followUp.subject,
        notes: followUp.notes ?? '',
        scheduled_at: toLocalInput(followUp.scheduled_at),
        assigned_to: followUp.assigned_to != null ? String(followUp.assigned_to) : '',
        reminder_enabled: followUp.reminder_enabled,
        reminder_at: toLocalInput(followUp.reminder_at),
      });
    } else {
      setForm(emptyForm);
    }
    setErrors({});
  }, [followUp]);

  const isSaving = isCreating || isUpdating;
  const submitError = createError || updateError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fieldErrors: typeof errors = {};
    if (!form.subject.trim()) fieldErrors.subject = 'Subject is required.';
    if (!form.scheduled_at) fieldErrors.scheduled_at = 'Scheduled date/time is required.';
    if (form.reminder_enabled && !form.reminder_at) {
      fieldErrors.reminder_at = 'Set a reminder time, or turn the reminder off.';
    }
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    const payload = {
      type: form.type,
      subject: form.subject.trim(),
      notes: form.notes.trim() || undefined,
      scheduled_at: form.scheduled_at,
      assigned_to: form.assigned_to ? Number(form.assigned_to) : undefined,
      reminder_enabled: form.reminder_enabled,
      reminder_at: form.reminder_enabled ? form.reminder_at : undefined,
    };

    try {
      if (isEdit && followUp) {
        await updateFollowUp({ id: followUp.id, payload }).unwrap();
      } else {
        await createFollowUp({ lead_id: leadId, ...payload }).unwrap();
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
          <span className="mb-1 block text-[12.5px] font-medium text-[--steel]">Type</span>
          <select
            value={form.type}
            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as LeadFollowUpType }))}
            className={inputClass(false)}
          >
            <option value="call">Call</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="email">Email</option>
            <option value="meeting">Meeting</option>
            <option value="site_visit">Site visit</option>
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-[12.5px] font-medium text-[--steel]">Scheduled for</span>
          <input
            type="datetime-local"
            value={form.scheduled_at}
            onChange={(e) => setForm((f) => ({ ...f, scheduled_at: e.target.value }))}
            className={inputClass(!!errors.scheduled_at)}
          />
          {errors.scheduled_at && (
            <span className="mt-1 block text-[11px] text-[--rust]">{errors.scheduled_at}</span>
          )}
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-[12.5px] font-medium text-[--steel]">Subject</span>
        <input
          type="text"
          value={form.subject}
          onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
          className={inputClass(!!errors.subject)}
        />
        {errors.subject && <span className="mt-1 block text-[11px] text-[--rust]">{errors.subject}</span>}
      </label>

      <label className="block">
        <span className="mb-1 block text-[12.5px] font-medium text-[--steel]">
          Assigned to <span className="font-normal text-[--steel]/60">(user ID — swap for your user picker)</span>
        </span>
        <input
          type="number"
          value={form.assigned_to}
          onChange={(e) => setForm((f) => ({ ...f, assigned_to: e.target.value }))}
          className={inputClass(false)}
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-[12.5px] font-medium text-[--steel]">Notes</span>
        <textarea
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          rows={3}
          className={inputClass(false)}
        />
      </label>

      <div className="rounded-lg border border-[--line] p-3">
        <label className="flex items-center gap-2 text-[12.5px] font-medium text-[--ink]">
          <input
            type="checkbox"
            checked={form.reminder_enabled}
            onChange={(e) => setForm((f) => ({ ...f, reminder_enabled: e.target.checked }))}
          />
          Set a reminder
        </label>
        {form.reminder_enabled && (
          <div className="mt-2">
            <input
              type="datetime-local"
              value={form.reminder_at}
              onChange={(e) => setForm((f) => ({ ...f, reminder_at: e.target.value }))}
              className={inputClass(!!errors.reminder_at)}
            />
            {errors.reminder_at && (
              <span className="mt-1 block text-[11px] text-[--rust]">{errors.reminder_at}</span>
            )}
          </div>
        )}
      </div>

      {submitError && (
        <p className="text-[12.5px] text-[--rust]">Couldn&apos;t save this follow-up. Please try again.</p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={isSaving}>
          {isSaving ? 'Saving…' : isEdit ? 'Save changes' : 'Schedule follow-up'}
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