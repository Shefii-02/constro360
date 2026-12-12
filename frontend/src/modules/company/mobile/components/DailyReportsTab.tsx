import { useState } from 'react';
import { useGetDprQuery, useGetDprsQuery } from '../api/mobileApi';
import { DprForm } from './DprForm';
import { AuthImage } from './AuthImage';
import { HINDRANCE_TYPES, WEATHER_OPTIONS } from '../types/mobile.types';
import { useMobilePermissions } from '../hooks/useMobilePermissions';
import { Button, ErrorState, LoadingState } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';

const weatherLabel = (v: string | null) => WEATHER_OPTIONS.find((w) => w.value === v)?.label ?? v ?? '—';
const hindranceLabel = (v: string) => HINDRANCE_TYPES.find((h) => h.value === v)?.label ?? v;

function ReportDetail({ id }: { id: number }) {
  const { data: r, isLoading, isError } = useGetDprQuery(id);
  if (isLoading) return <LoadingState label="Loading report…" />;
  if (isError || !r) return <ErrorState message="Could not load this report." />;

  return (
    <div className="space-y-4 text-sm text-[--ink]">
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div><dt className="text-xs text-[--steel]">Weather</dt><dd>{weatherLabel(r.weather)}{r.temperature_c != null ? ` · ${r.temperature_c}°C` : ''}</dd></div>
        <div><dt className="text-xs text-[--steel]">Labour on site</dt><dd>{r.labour_count}</dd></div>
        <div><dt className="text-xs text-[--steel]">Hours lost</dt><dd>{r.hours_lost ?? 0}</dd></div>
        <div><dt className="text-xs text-[--steel]">Submitted by</dt><dd>{r.submitted_by?.name ?? '—'}</dd></div>
      </dl>
      {r.progress_summary && <section><h4 className="text-xs font-semibold text-[--steel] uppercase mb-1">Work done</h4><p className="whitespace-pre-wrap">{r.progress_summary}</p></section>}
      {!!r.materials?.length && (
        <section>
          <h4 className="text-xs font-semibold text-[--steel] uppercase mb-1">Materials used</h4>
          <ul className="divide-y divide-[--line] border border-[--line] rounded-lg">
            {r.materials.map((m) => <li key={m.id} className="flex justify-between px-3 py-1.5"><span>{m.name}</span><span>{m.quantity} {m.unit}</span></li>)}
          </ul>
        </section>
      )}
      {!!r.hindrances?.length && (
        <section>
          <h4 className="text-xs font-semibold text-[--steel] uppercase mb-1">Hindrances</h4>
          <ul className="divide-y divide-[--line] border border-[--line] rounded-lg">
            {r.hindrances.map((h) => <li key={h.id} className="px-3 py-1.5"><span className="font-medium">{hindranceLabel(h.type)}</span> — {h.description} <span className="text-[--steel]">({h.hours_lost} h)</span></li>)}
          </ul>
        </section>
      )}
      {r.issues_summary && <section><h4 className="text-xs font-semibold text-[--steel] uppercase mb-1">Other issues</h4><p className="whitespace-pre-wrap">{r.issues_summary}</p></section>}
      {r.next_day_plan && <section><h4 className="text-xs font-semibold text-[--steel] uppercase mb-1">Plan for tomorrow</h4><p className="whitespace-pre-wrap">{r.next_day_plan}</p></section>}
      {!!r.media?.length && (
        <section>
          <h4 className="text-xs font-semibold text-[--steel] uppercase mb-1">Photos</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {r.media.map((m) => (
              <figure key={m.id} className="space-y-1">
                <AuthImage src={m.url} alt={m.caption ?? 'Site photo'} className="h-32 w-full object-cover rounded-lg border border-[--line]" />
                <figcaption className="text-[11px] text-[--steel]">
                  {m.captured_at ? new Date(m.captured_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : ''}
                  {m.latitude != null && m.longitude != null && (
                    <> · <a className="text-[--navy] hover:underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${m.latitude},${m.longitude}`}>📍 {m.latitude.toFixed(4)}, {m.longitude.toFixed(4)}</a></>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function DailyReportsTab({ projectId }: { projectId: number }) {
  const { canSubmitDpr } = useMobilePermissions();
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const { data, isLoading, isError } = useGetDprsQuery({ project_id: projectId, page, per_page: 15 });

  return (
    <div className="space-y-4">
      {canSubmitDpr && (
        <div className="flex justify-end">
          <Button variant={creating ? 'secondary' : 'primary'} onClick={() => setCreating((v) => !v)}>{creating ? 'Close' : 'New daily report'}</Button>
        </div>
      )}
      {creating && canSubmitDpr && <DprForm projectId={projectId} onSubmitted={() => setCreating(false)} />}

      {isLoading ? <LoadingState label="Loading reports…" /> : isError || !data ? <ErrorState message="Could not load daily reports." /> : !data.data.length ? (
        <div className="p-6 text-sm text-[--steel] bg-white border border-[--line] rounded-xl">No daily reports yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse bg-white border border-[--line] rounded-xl min-w-[640px]">
            <thead>
              <tr className="text-left bg-[--paper] text-[13px] text-[--ink]">
                <th className="py-3 px-3">Date</th><th className="py-3 pr-3">Weather</th><th className="py-3 pr-3">Labour</th><th className="py-3 pr-3">Materials</th><th className="py-3 pr-3">Hindrances</th><th className="py-3 pr-3">Photos</th><th className="py-3 pr-3">By</th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((r) => (
                <tr key={r.id} onClick={() => setOpenId(r.id)} className="border-t border-[--line] text-[13px] text-[--ink] hover:bg-[--paper] cursor-pointer">
                  <td className="py-2 px-3">{r.report_date}</td>
                  <td className="py-2 pr-3">{weatherLabel(r.weather)}</td>
                  <td className="py-2 pr-3">{r.labour_count}</td>
                  <td className="py-2 pr-3">{r.materials_count ?? 0}</td>
                  <td className="py-2 pr-3">{r.hindrances_count ?? 0}</td>
                  <td className="py-2 pr-3">{r.media_count ?? 0}</td>
                  <td className="py-2 pr-3">{r.submitted_by?.name ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.meta.last_page > 1 && (
            <div className="flex items-center justify-end gap-3 pt-3 text-sm">
              <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <span className="text-[--steel]">Page {data.meta.current_page} of {data.meta.last_page}</span>
              <Button variant="secondary" disabled={page >= data.meta.last_page} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          )}
        </div>
      )}

      <Modal open={openId !== null} onClose={() => setOpenId(null)} title="Daily report" width="max-w-2xl">
        {openId !== null && <ReportDetail id={openId} />}
      </Modal>
    </div>
  );
}
