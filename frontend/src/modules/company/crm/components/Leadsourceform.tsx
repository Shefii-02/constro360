import { useState, type FormEvent } from 'react';
import { useCreateLeadSourceMutation, useUpdateLeadSourceMutation } from '../api/leadApi';
import { Button, Field } from '../../shared/components/ui';
import type { LeadSource } from '../types/lead.types';

interface LeadSourceFormProps {
  source?: LeadSource;
  onSaved: () => void;
  onCancel: () => void;
}

const inputClass =
  'w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow';

export function LeadSourceForm({ source, onSaved, onCancel }: LeadSourceFormProps) {
  const [name, setName] = useState(source?.name ?? '');
  const [isActive, setIsActive] = useState(source?.is_active ?? true);
  const [createSource, { isLoading: isCreating }] = useCreateLeadSourceMutation();
  const [updateSource, { isLoading: isUpdating }] = useUpdateLeadSourceMutation();
  const [error, setError] = useState<string | null>(null);

  const saving = isCreating || isUpdating;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (source) {
        await updateSource({ id: source.id, data: { name, is_active: isActive } }).unwrap();
      } else {
        // CreateLeadSourcePayload is name-only — new sources start active by default on the backend.
        await createSource({ name }).unwrap();
      }
      onSaved();
    } catch {
      setError('Could not save this source. Please try again.');
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Name" htmlFor="source-name">
        <input id="source-name" required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      </Field>

      {source && (
        <label className="flex items-center gap-2 text-sm text-[--ink]">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="rounded border-[--line]"
          />
          Active
        </label>
      )}

      {error && <p className="text-sm text-[--rust]">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : source ? 'Save' : 'Add source'}
        </Button>
      </div>
    </form>
  );
}