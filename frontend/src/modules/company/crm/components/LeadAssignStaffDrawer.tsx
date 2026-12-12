import { useEffect, useState, type FormEvent } from 'react';
import { useAssignLeadMutation, useGetAssignableStaffQuery } from '../api/leadApi';
import { Button, Field } from '../../shared/components/ui';
import { Drawer } from '../../shared/components/ui/drawer';
import type { Lead } from '../types/lead.types';

interface LeadAssignStaffDrawerProps {
  /** The lead being (re)assigned, or null to keep the drawer closed. */
  lead: Lead | null;
  onClose: () => void;
}

const UNASSIGNED = '';

const inputClass =
  'w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow';

export function LeadAssignStaffDrawer({ lead, onClose }: LeadAssignStaffDrawerProps) {
  const open = lead !== null;
  const { data: staff, isLoading: isLoadingStaff } = useGetAssignableStaffQuery(undefined, { skip: !open });
  const [assignLead, { isLoading: isAssigning }] = useAssignLeadMutation();
  const [selected, setSelected] = useState<string>(UNASSIGNED);
  const [error, setError] = useState<string | null>(null);

  // Re-sync the select to whichever lead just opened (not just on mount —
  // clicking a different row's "Switch staff" while this is already mounted
  // needs to reset the field too).
  useEffect(() => {
    setSelected(lead?.assigned_to?.key ?? UNASSIGNED);
    setError(null);
  }, [lead?.id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!lead) return;
    setError(null);
    try {
      const [kind, rawId] = selected === UNASSIGNED ? [null, ''] : selected.split(':');
      await assignLead({
        id: lead.id,
        assigned_to: kind === 'u' ? Number(rawId) : null,
        assigned_employee_id: kind === 'e' ? Number(rawId) : null,
      }).unwrap();
      onClose();
    } catch {
      setError('Could not update the assignment. Please try again.');
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={lead?.assigned_to ? 'Switch staff' : 'Assign staff'}
      description={lead ? `${lead.lead_code} · ${lead.name}` : undefined}
    >
      {lead && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Assigned to" htmlFor="assign-staff">
            <select
              id="assign-staff"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              disabled={isLoadingStaff}
              className={inputClass}
            >
              <option value={UNASSIGNED}>— Unassigned —</option>
              {staff?.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>

          {error && <p className="text-sm text-[--rust]">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={onClose} disabled={isAssigning}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={isAssigning}>
              {isAssigning ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </form>
      )}
    </Drawer>
  );
}