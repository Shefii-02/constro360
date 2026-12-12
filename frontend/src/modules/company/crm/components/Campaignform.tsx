import { useState, type FormEvent } from 'react';
import { useCreateCampaignMutation, useUpdateCampaignMutation } from '../api/leadApi';
import { Button, Field } from '../../shared/components/ui';
import type { Campaign, CampaignChannel } from '../types/lead.types';

const CHANNELS: CampaignChannel[] = ['social', 'referral', 'cold_call', 'website', 'exhibition', 'other'];
const STATUSES: ('planned' | 'active' | 'completed')[] = ['planned', 'active', 'completed'];

interface CampaignFormProps {
  campaign?: Campaign;
  onSaved: () => void;
  onCancel: () => void;
}

const inputClass =
  'w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow';

export function CampaignForm({ campaign, onSaved, onCancel }: CampaignFormProps) {
  const [name, setName] = useState(campaign?.name ?? '');
  const [channel, setChannel] = useState<CampaignChannel>(campaign?.channel ?? 'social');
  const [startDate, setStartDate] = useState(campaign?.start_date ?? '');
  const [endDate, setEndDate] = useState(campaign?.end_date ?? '');
  const [budget, setBudget] = useState(campaign?.budget != null ? String(campaign.budget) : '');
  const [status, setStatus] = useState<'planned' | 'active' | 'completed'>(
    (campaign?.status as 'planned' | 'active' | 'completed') ?? 'planned'
  );
  const [createCampaign, { isLoading: isCreating }] = useCreateCampaignMutation();
  const [updateCampaign, { isLoading: isUpdating }] = useUpdateCampaignMutation();
  const [error, setError] = useState<string | null>(null);

  const saving = isCreating || isUpdating;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const payload = {
      name,
      channel,
      start_date: startDate,
      end_date: endDate || null,
      budget: budget ? Number(budget) : null,
      status,
    };
    try {
      if (campaign) {
        await updateCampaign({ id: campaign.id, data: payload }).unwrap();
      } else {
        await createCampaign(payload).unwrap();
      }
      onSaved();
    } catch {
      setError('Could not save this campaign. Please try again.');
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Name" htmlFor="campaign-name">
        <input id="campaign-name" required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      </Field>

      <Field label="Channel" htmlFor="campaign-channel">
        <select id="campaign-channel" value={channel} onChange={(e) => setChannel(e.target.value as CampaignChannel)} className={inputClass}>
          {CHANNELS.map((c) => (
            <option key={c} value={c}>
              {c.replace('_', ' ')}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Start date" htmlFor="campaign-start">
          <input id="campaign-start" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputClass} />
        </Field>
        <Field label="End date" htmlFor="campaign-end">
          <input id="campaign-end" type="date" value={endDate ?? ''} onChange={(e) => setEndDate(e.target.value)} className={inputClass} />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Budget" htmlFor="campaign-budget">
          <input id="campaign-budget" type="number" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Status" htmlFor="campaign-status">
          <select id="campaign-status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={inputClass}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {error && <p className="text-sm text-[--rust]">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : campaign ? 'Save' : 'Add campaign'}
        </Button>
      </div>
    </form>
  );
}