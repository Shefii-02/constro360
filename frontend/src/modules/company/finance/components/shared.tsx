import { toast } from 'react-toastify';
import { useGetClientsQuery } from '../../clients/api/clientApi';
import { Select } from '../../shared/components/ui';
import { rtkErrorMessage } from '../../shared/utils/rtkError';

export const num = (v: string | number | null | undefined) => Number(v ?? 0);

export async function runWithToast(fn: () => Promise<unknown>, msg: string, done?: () => void) {
  try {
    await fn();
    toast.success(msg);
    done?.();
  } catch (err) {
    toast.error(rtkErrorMessage(err));
  }
}

export function ClientSelect({ value, onChange }: { value?: number; onChange: (id: number | undefined) => void }) {
  const { data } = useGetClientsQuery({ per_page: 100 });
  return (
    <Select required value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}>
      <option value="">Select client…</option>
      {data?.data.map((c) => (
        <option key={c.id} value={c.id}>{c.name}{c.gstin ? ` · ${c.gstin}` : ''}</option>
      ))}
    </Select>
  );
}

/** Simple horizontal bar for budget/actual style comparisons. */
export function Bar({ value, max, tone = 'navy' }: { value: number; max: number; tone?: 'navy' | 'rust' | 'green' | 'amber' }) {
  const color = { navy: 'bg-[--navy]', rust: 'bg-[--rust]', green: 'bg-[--green]', amber: 'bg-[--amber-dark]' }[tone];
  return (
    <div className="h-1.5 rounded-full bg-[--paper] w-full">
      <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%` }} />
    </div>
  );
}
