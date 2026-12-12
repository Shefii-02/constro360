import { useState, type FormEvent } from 'react';
import { useGetLabourersQuery, useMarkAttendanceMutation } from '../api/labourApi';
import { today } from '../../shared/utils/format';
import type { AttendanceStatus } from '../types/labour.types';

/**
 * Bulk attendance marking — matches the site engineer mobile screen shape:
 * one project, one date, a crew of labourer IDs, one status applied to all.
 */
export function AttendanceForm({ projectId, onSaved }: { projectId: number; onSaved?: () => void }) {
  const [markAttendance, { isLoading, error }] = useMarkAttendanceMutation();
  const { data: all } = useGetLabourersQuery({ status: 'active', per_page: 100 });
  const [picked, setPicked] = useState<number[]>([]);
  const [q, setQ] = useState('');
  const [date, setDate] = useState(today());
  const [status, setStatus] = useState<AttendanceStatus>('present');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!picked.length) return;
    await markAttendance({ labourer_ids: picked, project_id: projectId, date, status }).unwrap();
    onSaved?.();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 max-w-md bg-white border border-[--line] rounded-xl p-5 blueprint-card">
      <div>
        <label htmlFor="att-search" className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">
          Labourers ({picked.length} selected)
        </label>
        <input
          id="att-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name"
          className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow"
        />
        <div className="mt-2 max-h-48 overflow-y-auto border border-[--line] rounded-lg divide-y divide-[--line]">
          {(all?.data ?? [])
            .filter((l) => l.name.toLowerCase().includes(q.toLowerCase()))
            .map((l) => (
              <label key={l.id} className="flex items-center gap-2 px-3 py-1.5 text-sm cursor-pointer hover:bg-[--paper]">
                <input
                  type="checkbox"
                  checked={picked.includes(l.id)}
                  onChange={(e) => setPicked((p) => (e.target.checked ? [...p, l.id] : p.filter((x) => x !== l.id)))}
                />
                <span className="flex-1">{l.name}</span>
                <span className="text-xs text-[--steel]">{l.primary_skill?.name ?? l.skill_category?.name ?? ''}</span>
              </label>
            ))}
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Date</label>
        <input type="date" required max={today()} value={date} onChange={(e) => setDate(e.target.value)} className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow" />
      </div>
      <div>
        <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Status</label>
        <select value={status} onChange={(e) => setStatus(e.target.value as AttendanceStatus)} className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow">
          <option value="present">Present</option>
          <option value="absent">Absent</option>
          <option value="half_day">Half Day</option>
        </select>
      </div>

      {error && <p className="text-sm text-[--rust]">{(error as any)?.data?.message ?? 'Could not mark attendance.'}</p>}

      <button type="submit" disabled={isLoading || !picked.length} className="bg-[--navy] hover:bg-[--navy-deep] text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors">
        {isLoading ? 'Saving…' : 'Mark Attendance'}
      </button>
    </form>
  );
}
