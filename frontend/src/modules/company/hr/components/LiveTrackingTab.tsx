import { useMemo, useState } from 'react';
import { useGetLiveStaffQuery, useGetSitesQuery, useGetTrailQuery, useSetSiteMutation } from '../api/hrApi';
import { LiveMap } from './LiveMap';
import { Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { KpiTile } from '../../shared/components/charts/charts';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { runWithToast } from '../../finance/components/shared';
import { today } from '../../shared/utils/format';
import type { LiveStaff, Presence } from '../types/hr.types';

const tone: Record<Presence, 'green' | 'amber' | 'neutral'> = { online: 'green', idle: 'amber', offline: 'neutral' };
const ago = (m: number) => (m < 1 ? 'just now' : m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 1440)} d`);

export function LiveTrackingTab() {
  const [projectId, setProjectId] = useState<number>();
  const [filter, setFilter] = useState<'all' | Presence | 'outside'>('all');
  const [selected, setSelected] = useState<number | null>(null);
  const [trailDate, setTrailDate] = useState(today());
  const [showTrail, setShowTrail] = useState(false);
  const [sitesOpen, setSitesOpen] = useState(false);

  const { data, isLoading, isError, isFetching, refetch } = useGetLiveStaffQuery({ project_id: projectId }, { pollingInterval: 20000 });
  const trail = useGetTrailQuery({ employeeId: selected ?? 0, date: trailDate }, { skip: !showTrail || !selected });

  const rows = useMemo(() => (data?.data ?? []).filter((s) => filter === 'all' ? true : filter === 'outside' ? s.duty === 'on_duty' && s.inside_geofence === false : s.presence === filter), [data, filter]);
  const sel = data?.data.find((s) => s.employee_id === selected) ?? null;

  if (isLoading) return <LoadingState label="Locating staff…" />;
  if (isError || !data) return <ErrorState message="Live tracking is available to admins, HR, CEO and project managers only." />;
  const s = data.summary;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <KpiTile label="Tracked" value={s.tracked} />
        <KpiTile label="Online now" value={s.online} tone="good" sub="ping < 5 min" />
        <KpiTile label="Idle" value={s.idle} tone="warning" sub="5–30 min" />
        <KpiTile label="Offline" value={s.offline} />
        <KpiTile label="On duty" value={s.on_duty} sub="checked in, not out" />
        <KpiTile label="Outside geofence" value={s.outside_geofence} tone={s.outside_geofence ? 'critical' : 'good'} sub="on duty, away from site" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="w-64"><ProjectSelect allowAll value={projectId} onChange={setProjectId} /></div>
        <Select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
          <option value="all">All staff</option><option value="online">Online</option><option value="idle">Idle</option><option value="offline">Offline</option><option value="outside">Outside geofence</option>
        </Select>
        <Button variant="secondary" onClick={() => refetch()}>{isFetching ? 'Refreshing…' : 'Refresh'}</Button>
        <Button variant="secondary" onClick={() => setSitesOpen(true)}>Site geofences</Button>
        <span className="text-xs text-[--steel] ml-auto">Auto-refreshes every 20 s</span>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-2">
          <LiveMap staff={rows} sites={data.sites} selectedId={selected} onSelect={(id) => { setSelected(id); }} trail={showTrail ? trail.data?.data : undefined} />
          {!data.data.length && <p className="text-xs text-[--steel]">No staff have shared a location yet. Field staff open the <b>Field app</b> on their phone and tap <b>Start sharing</b>.</p>}
        </div>

        <div className="space-y-3">
          {sel ? (
            <div className="bg-white border border-[--line] rounded-xl p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div><div className="font-display font-semibold">{sel.name}</div><div className="text-xs text-[--steel]">{[sel.designation, sel.employee_code].filter(Boolean).join(' · ')}</div></div>
                <Badge tone={tone[sel.presence]}>{sel.presence}</Badge>
              </div>
              <dl className="text-[13px] grid grid-cols-2 gap-y-1">
                <dt className="text-[--steel]">Last seen</dt><dd>{ago(sel.minutes_ago)} ago</dd>
                <dt className="text-[--steel]">Duty</dt><dd className="capitalize">{sel.duty.replace(/_/g, ' ')}</dd>
                <dt className="text-[--steel]">Project</dt><dd>{sel.project ?? '—'}</dd>
                <dt className="text-[--steel]">From site</dt><dd className={sel.inside_geofence === false ? 'text-[--rust] font-medium' : ''}>{sel.distance_from_site_m != null ? `${sel.distance_from_site_m} m${sel.inside_geofence === false ? ' ⚠' : ''}` : '—'}</dd>
                <dt className="text-[--steel]">Battery</dt><dd>{sel.battery_pct != null ? `${sel.battery_pct}%` : '—'}</dd>
                <dt className="text-[--steel]">Accuracy</dt><dd>{sel.accuracy_m != null ? `±${Math.round(sel.accuracy_m)} m` : '—'}</dd>
              </dl>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-[--line]">
                {sel.phone && <a href={`tel:${sel.phone}`}><Button variant="secondary">Call</Button></a>}
                <a target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${sel.lat},${sel.lng}`}><Button variant="secondary">Open in Maps</Button></a>
                <Button variant={showTrail ? 'primary' : 'secondary'} onClick={() => setShowTrail((v) => !v)}>{showTrail ? 'Hide trail' : 'Show trail'}</Button>
              </div>
              {showTrail && (
                <div className="space-y-2">
                  <Input type="date" value={trailDate} max={today()} onChange={(e) => setTrailDate(e.target.value)} />
                  {trail.isFetching ? <p className="text-xs text-[--steel]">Loading trail…</p> : trail.data && (
                    <p className="text-xs text-[--steel]">{trail.data.summary.points} points · {trail.data.summary.distance_km} km travelled
                      {trail.data.summary.first_seen && ` · ${trail.data.summary.first_seen.slice(11, 16)}–${trail.data.summary.last_seen?.slice(11, 16)}`}</p>
                  )}
                </div>
              )}
            </div>
          ) : <div className="bg-white border border-dashed border-[--line] rounded-xl p-4 text-sm text-[--steel]">Select a person on the map or in the list to see details, call them or replay their movement trail.</div>}

          <div className="max-h-[360px] overflow-auto">
            {!rows.length ? <EmptyState title="No staff match" /> : (
              <ul className="bg-white border border-[--line] rounded-xl divide-y divide-[--line]">
                {rows.map((r: LiveStaff) => (
                  <li key={r.employee_id}>
                    <button onClick={() => setSelected(r.employee_id)} className={`w-full text-left px-3 py-2.5 flex items-center gap-3 hover:bg-[--paper] ${r.employee_id === selected ? 'bg-[--paper]' : ''}`}>
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: r.presence === 'online' ? '#1baf7a' : r.presence === 'idle' ? '#eda100' : '#8a94a3' }} />
                      <span className="min-w-0 flex-1"><span className="block text-[13px] font-medium truncate">{r.name}</span><span className="block text-xs text-[--steel] truncate">{r.project ?? r.designation ?? '—'}</span></span>
                      <span className="text-right text-xs text-[--steel]">{ago(r.minutes_ago)}{r.duty === 'on_duty' && r.inside_geofence === false && <span className="block text-[--rust]">outside</span>}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <SitesModal open={sitesOpen} onClose={() => setSitesOpen(false)} />
    </div>
  );
}

function SitesModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data } = useGetSitesQuery(undefined, { skip: !open });
  const [save, state] = useSetSiteMutation();
  const [edit, setEdit] = useState<{ id: number; lat: string; lng: string; radius: string } | null>(null);

  const useMyLocation = () => navigator.geolocation?.getCurrentPosition((p) => setEdit((e) => e && { ...e, lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6) }));

  return (
    <Modal open={open} onClose={onClose} title="Site locations & geofences" width="max-w-2xl">
      <p className="text-xs text-[--steel] mb-3">Staff checking in more than the radius away from the site are flagged. Stand at the site and use “Use my location”, or type coordinates.</p>
      <Table>
        <Thead><tr><Th>Project</Th><Th>Latitude</Th><Th>Longitude</Th><Th>Radius</Th><Th /></tr></Thead>
        <Tbody>{data?.data.map((s) => (
          <Tr key={s.id}>
            <Td>{s.name}<span className="block text-xs text-[--steel]">{s.project_code}</span></Td>
            <Td>{s.site_latitude ?? '—'}</Td><Td>{s.site_longitude ?? '—'}</Td><Td>{s.geofence_radius_m} m</Td>
            <Td><button className="text-xs text-[--navy] font-medium" onClick={() => setEdit({ id: s.id, lat: s.site_latitude ?? '', lng: s.site_longitude ?? '', radius: String(s.geofence_radius_m) })}>Set</button></Td>
          </Tr>
        ))}</Tbody>
      </Table>
      {edit && (
        <form className="mt-4 space-y-3 border-t border-[--line] pt-4" onSubmit={(e) => { e.preventDefault(); runWithToast(() => save({ id: edit.id, site_latitude: Number(edit.lat), site_longitude: Number(edit.lng), geofence_radius_m: Number(edit.radius) || 200 }).unwrap(), 'Site saved', () => setEdit(null)); }}>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Latitude"><Input required type="number" step="any" value={edit.lat} onChange={(e) => setEdit({ ...edit, lat: e.target.value })} /></Field>
            <Field label="Longitude"><Input required type="number" step="any" value={edit.lng} onChange={(e) => setEdit({ ...edit, lng: e.target.value })} /></Field>
            <Field label="Radius (m)"><Input type="number" min="20" value={edit.radius} onChange={(e) => setEdit({ ...edit, radius: e.target.value })} /></Field>
          </div>
          <div className="flex gap-2 justify-end"><Button type="button" variant="secondary" onClick={useMyLocation}>Use my location</Button><Button type="button" variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button type="submit" disabled={state.isLoading}>Save</Button></div>
        </form>
      )}
    </Modal>
  );
}
