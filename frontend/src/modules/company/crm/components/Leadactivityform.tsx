import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useCreateLeadActivityMutation, useGetStaffQuery, useUpdateLeadActivityMutation } from '../api/leadApi';
import { useLeadPermissions } from '../hooks/useLeadPermissions';
import { Button, Field } from '../../shared/components/ui';
import type { ActivityOutcome, ActivityPriority, ActivityType, LeadActivity } from '../types/lead.types';

const TYPE_LABELS: Record<ActivityType, string> = {
  call: 'Call',
  whatsapp: 'WhatsApp',
  email: 'Email',
  meeting: 'Meeting',
  site_visit: 'Site Visit',
  note: 'Note',
  followup: 'Follow-up',
  reminder: 'Reminder',
};

const OUTCOME_LABELS: Record<ActivityOutcome, string> = {
  connected: 'Connected',
  no_answer: 'No Answer',
  interested: 'Interested',
  not_interested: 'Not Interested',
  follow_up_required: 'Follow-up Required',
  rescheduled: 'Rescheduled',
  completed: 'Completed',
};

const PRIORITIES: ActivityPriority[] = ['low', 'medium', 'high'];

const inputClass =
  'w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow';

interface LeadActivityFormProps {
  leadId: number;
  activity?: LeadActivity;
  onSaved: () => void;
  onCancel: () => void;
}

export function LeadActivityForm({ leadId, activity, onSaved, onCancel }: LeadActivityFormProps) {
  const { canLogCall, canLogMeeting, canLogReminder } = useLeadPermissions();
  const { data: staff } = useGetStaffQuery();

  // 'whatsapp', 'email', 'site_visit', 'note', and 'followup' aren't behind
  // a specific CRM feature flag in useLeadPermissions today — confirm with
  // backend whether any of them should be gated too.
  const availableTypes = (Object.keys(TYPE_LABELS) as ActivityType[]).filter((t) => {
    if (t === 'call') return canLogCall;
    if (t === 'meeting') return canLogMeeting;
    if (t === 'reminder') return canLogReminder;
    return true;
  });

  const [type, setType] = useState<ActivityType>(activity?.type ?? availableTypes[0] ?? 'note');
  const [subject, setSubject] = useState(activity?.subject ?? '');
  const [description, setDescription] = useState(activity?.description ?? '');
  const [activityAt, setActivityAt] = useState(activity?.activity_at ?? '');
  const [nextFollowUpAt, setNextFollowUpAt] = useState(activity?.next_follow_up_at ?? '');
  const [outcome, setOutcome] = useState<ActivityOutcome | ''>(activity?.outcome ?? '');
  const [assignedTo, setAssignedTo] = useState<string>(activity?.assigned_to ? String(activity.assigned_to.id) : '');
  const [priority, setPriority] = useState<ActivityPriority>(activity?.priority ?? 'medium');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [createActivity, { isLoading: isCreating }] = useCreateLeadActivityMutation();
  const [updateActivity, { isLoading: isUpdating }] = useUpdateLeadActivityMutation();
  const saving = isCreating || isUpdating;

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setAttachment(e.target.files?.[0] ?? null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const payload = {
      type,
      subject: subject || null,
      description: description || null,
      activity_at: activityAt || null,
      next_follow_up_at: nextFollowUpAt || null,
      outcome: outcome || null,
      assigned_to: assignedTo ? Number(assignedTo) : null,
      priority,
      attachment,
    };
    try {
      if (activity) {
        await updateActivity({ leadId, activityId: activity.id, data: payload }).unwrap();
      } else {
        await createActivity({ leadId, data: payload }).unwrap();
      }
      onSaved();
    } catch {
      setError('Could not save this activity. Please try again.');
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Activity Type" htmlFor="activity-type">
        <select id="activity-type" value={type} onChange={(e) => setType(e.target.value as ActivityType)} className={inputClass}>
          {availableTypes.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Subject" htmlFor="activity-subject">
        <input
          id="activity-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Short summary, e.g. Discussed villa requirement"
          maxLength={255}
          className={inputClass}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Date & Time" htmlFor="activity-date">
          <input
            id="activity-date"
            type="datetime-local"
            value={activityAt ?? ''}
            onChange={(e) => setActivityAt(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Outcome" htmlFor="activity-outcome">
          <select
            id="activity-outcome"
            value={outcome}
            onChange={(e) => setOutcome(e.target.value as ActivityOutcome | '')}
            className={inputClass}
          >
            <option value="">— Not set —</option>
            {(Object.keys(OUTCOME_LABELS) as ActivityOutcome[]).map((o) => (
              <option key={o} value={o}>
                {OUTCOME_LABELS[o]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Description" htmlFor="activity-description">
        <textarea
          id="activity-description"
          rows={3}
          value={description ?? ''}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What happened / discussion details"
          className={inputClass}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Next Follow-up" htmlFor="activity-next-followup">
          <input
            id="activity-next-followup"
            type="datetime-local"
            value={nextFollowUpAt ?? ''}
            onChange={(e) => setNextFollowUpAt(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Priority" htmlFor="activity-priority">
          <select id="activity-priority" value={priority} onChange={(e) => setPriority(e.target.value as ActivityPriority)} className={inputClass}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p[0].toUpperCase() + p.slice(1)}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Assigned To" htmlFor="activity-assigned-to">
        <select id="activity-assigned-to" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} className={inputClass}>
          <option value="">Unassigned</option>
          {staff?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Attachment" htmlFor="activity-attachment">
        <input
          id="activity-attachment"
          type="file"
          onChange={handleFileChange}
          className="w-full text-sm border border-[--line] rounded-lg px-3 py-2 file:mr-3 file:px-3 file:py-1.5 file:rounded-md file:border-0 file:bg-[--paper] file:text-[--ink] file:text-xs file:font-medium"
        />
        {activity?.attachment_path && !attachment && (
          <p className="text-[11px] text-[--steel] mt-1">Current file stays unless you choose a new one.</p>
        )}
      </Field>

      {error && <p className="text-sm text-[--rust]">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : activity ? 'Save' : 'Save Activity'}
        </Button>
      </div>
    </form>
  );
}