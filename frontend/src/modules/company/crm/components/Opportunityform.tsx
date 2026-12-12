import { useState, type FormEvent } from 'react';
import { useCreateOpportunityMutation, useGetStaffQuery, useUpdateOpportunityMutation } from '../api/leadApi';
import { Button, Field } from '../../shared/components/ui';
import type { Opportunity } from '../types/lead.types';

const STAGE_SUGGESTIONS = [
  'Qualification',
  'Site Visit Scheduled',
  'Site Visit Completed',
  'Requirement / Design',
  'BOQ',
  'Estimate',
  'Proposal Sent',
  'Negotiation',
  'Client Approval',
  'Contract',
];

const inputClass =
  'w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow';

interface OpportunityFormProps {
  /** Pre-fills lead_id when created from the Lead details page. Ignored in edit mode. */
  leadId?: number;
  /** Pass an existing opportunity to edit it; omit to create a new one. */
  opportunity?: Opportunity;
  onSaved: (opportunity: Opportunity) => void;
  onCancel: () => void;
}

export function OpportunityForm({ leadId, opportunity, onSaved, onCancel }: OpportunityFormProps) {
  const { data: staff } = useGetStaffQuery();
  const [createOpportunity, { isLoading: isCreating }] = useCreateOpportunityMutation();
  const [updateOpportunity, { isLoading: isUpdating }] = useUpdateOpportunityMutation();
  const isSaving = isCreating || isUpdating;

  const [title, setTitle] = useState(opportunity?.title ?? '');
  const [projectType, setProjectType] = useState(opportunity?.project_type ?? '');
  const [location, setLocation] = useState(opportunity?.location ?? '');
  const [estimatedArea, setEstimatedArea] = useState(opportunity?.estimated_area != null ? String(opportunity.estimated_area) : '');
  const [estimatedValue, setEstimatedValue] = useState(opportunity?.estimated_value != null ? String(opportunity.estimated_value) : '');
  const [expectedStartDate, setExpectedStartDate] = useState(opportunity?.expected_start_date ?? '');
  const [stage, setStage] = useState(opportunity?.stage ?? '');
  const [probability, setProbability] = useState(opportunity?.probability != null ? String(opportunity.probability) : '');
  const [assignedTo, setAssignedTo] = useState(opportunity?.assigned_to ? String(opportunity.assigned_to.id) : '');
  const [notes, setNotes] = useState(opportunity?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const fields = {
      title,
      project_type: projectType || null,
      location: location || null,
      estimated_area: estimatedArea ? Number(estimatedArea) : null,
      estimated_value: estimatedValue ? Number(estimatedValue) : null,
      expected_start_date: expectedStartDate || null,
      stage: stage || null,
      probability: probability ? Number(probability) : null,
      assigned_to: assignedTo ? Number(assignedTo) : null,
      notes: notes || null,
    };

    try {
      const result = opportunity
        ? await updateOpportunity({ id: opportunity.id, data: fields, leadId }).unwrap()
        : await createOpportunity({ ...fields, lead_id: leadId ?? null }).unwrap();
      onSaved(result);
    } catch {
      setError('Could not save this opportunity. Please try again.');
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Opportunity Name" htmlFor="opportunity-title">
        <input
          id="opportunity-title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Villa Construction - Thrissur"
          className={inputClass}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Project Type" htmlFor="opportunity-project-type">
          <input id="opportunity-project-type" value={projectType} onChange={(e) => setProjectType(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Site Location" htmlFor="opportunity-location">
          <input id="opportunity-location" value={location} onChange={(e) => setLocation(e.target.value)} className={inputClass} />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Approx. Area (sq.ft)" htmlFor="opportunity-area">
          <input id="opportunity-area" type="number" min={0} value={estimatedArea} onChange={(e) => setEstimatedArea(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Expected Value" htmlFor="opportunity-value">
          <input id="opportunity-value" type="number" min={0} value={estimatedValue} onChange={(e) => setEstimatedValue(e.target.value)} className={inputClass} />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Expected Start" htmlFor="opportunity-start">
          <input id="opportunity-start" type="date" value={expectedStartDate} onChange={(e) => setExpectedStartDate(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Probability (%)" htmlFor="opportunity-probability">
          <input
            id="opportunity-probability"
            type="number"
            min={0}
            max={100}
            value={probability}
            onChange={(e) => setProbability(e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="Stage" htmlFor="opportunity-stage">
        <input id="opportunity-stage" list="opportunity-stage-suggestions" value={stage} onChange={(e) => setStage(e.target.value)} className={inputClass} />
        <datalist id="opportunity-stage-suggestions">
          {STAGE_SUGGESTIONS.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </Field>

      <Field label="Assigned Salesperson" htmlFor="opportunity-assigned">
        <select id="opportunity-assigned" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} className={inputClass}>
          <option value="">Unassigned</option>
          {staff?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Notes" htmlFor="opportunity-notes">
        <textarea id="opportunity-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
      </Field>

      {error && <p className="text-sm text-[--rust]">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" disabled={isSaving}>
          {isSaving ? 'Saving…' : opportunity ? 'Save changes' : 'Create Opportunity'}
        </Button>
      </div>
    </form>
  );
}