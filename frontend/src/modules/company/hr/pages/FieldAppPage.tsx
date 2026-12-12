import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCheckInMutation, useCheckOutMutation, useGetMyAttendanceQuery } from '../api/hrApi';
import { useGpsTracker } from '../hooks/GpsTracker';
import { Badge, Button, ErrorState, LoadingState, Select } from '../../shared/components/ui';
import { toast } from 'react-toastify';

const km = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`);
function dist(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  return 2 * R * Math.asin(Math.sqrt(Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2));
}

/** Mobile-first "Field app": GPS check-in / check-out, location sharing and today's summary. */
export function FieldAppPage() {
  const { data, isLoading, isError } = useGetMyAttendanceQuery();
  const [checkIn, ci] = useCheckInMutation();
  const [checkOut, co] = useCheckOutMutation();
  const gps = useGpsTracker();
  const [projectId, setProjectId] = useState<number | ''>('');
  const [busy, setBusy] = useState(false);

  const me = data?.data;
  const projects = me?.projects ?? [];
  const nearest = useMemo(() => {
    if (!gps.last) return null;
    const withSite = projects.filter((p) => p.site_latitude && p.site_longitude).map((p) => ({ p, d: dist(gps.last!, { lat: Number(p.site_latitude), lng: Number(p.site_longitude) }) }));
    return withSite.sort((a, b) => a.d - b.d)[0] ?? null;
  }, [gps.last, projects]);

  if (isLoading) return <div className="p-4"><LoadingState /></div>;
  if (isError || !me) return <div className="p-4"><ErrorState message="Could not load your attendance." /></div>;
  if (!me.employee) return <div className="p-4 max-w-md mx-auto"><ErrorState message="Your login is not linked to an employee profile. Ask HR to link it (HR → Employees → Link login user)." /></div>;

  const t = me.today;
  const checkedIn = !!t?.check_in_at;
  const checkedOut = !!t?.check_out_at;
  const chosen = Number(projectId) || nearest?.p.id;

  async function act(kind: 'in' | 'out') {
    setBusy(true);
    try {
      const pos = await gps.getFix();
      const base = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
      if (kind === 'in') {
        const r = await checkIn({ ...base, project_id: chosen, source: 'mobile' }).unwrap();
        toast.success(r.late ? 'Checked in (late)' : 'Checked in');
        if (r.geofence.inside === false) toast.warn(`You are ${km(r.geofence.distance_m ?? 0)} from the site — outside the geofence. HR will see this.`);
      } else {
        const r = await checkOut(base).unwrap();
        toast.success('Checked out. Have a good evening!');
        if (r.geofence.inside === false) toast.warn('Checked out away from the site.');
      }
      if (!gps.sharing && me?.employee?.is_field_staff) gps.start();
    } catch (e) {
      const err = e as { data?: { message?: string }; message?: string };
      toast.error(err.data?.message ?? err.message ?? 'Something went wrong');
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-md mx-auto p-4 space-y-4">
      <div>
        <p className="text-xs text-[--steel]">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="font-display text-xl font-semibold">{me.employee.name}</h1>
        <p className="text-xs text-[--steel]">{me.employee.employee_code}{me.shift ? ` · Shift ${me.shift.start_time.slice(0, 5)}–${me.shift.end_time.slice(0, 5)}` : ''}</p>
      </div>

      {/* attendance card */}
      <div className="bg-white border border-[--line] rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Today</span>
          {checkedOut ? <Badge tone="neutral">Day complete</Badge> : checkedIn ? <Badge tone="green">● On duty</Badge> : <Badge tone="amber">Not checked in</Badge>}
        </div>
        <div className="grid grid-cols-3 text-center">
          <div><div className="font-display text-lg font-bold">{t?.check_in_at?.slice(11, 16) ?? '--:--'}</div><div className="text-[11px] text-[--steel] uppercase">In{t?.is_late ? ' · late' : ''}</div></div>
          <div><div className="font-display text-lg font-bold">{t?.check_out_at?.slice(11, 16) ?? '--:--'}</div><div className="text-[11px] text-[--steel] uppercase">Out</div></div>
          <div><div className="font-display text-lg font-bold">{t?.worked_minutes ? `${Math.floor(t.worked_minutes / 60)}h ${t.worked_minutes % 60}m` : '--'}</div><div className="text-[11px] text-[--steel] uppercase">Worked</div></div>
        </div>
        {t?.check_in_in_geofence === false && <p className="text-xs text-[--rust]">⚠ You checked in {t.check_in_distance_m} m away from the site.</p>}

        {!checkedIn && (
          <div className="space-y-2">
            <Select value={projectId} onChange={(e) => setProjectId(e.target.value ? Number(e.target.value) : '')}>
              <option value="">{nearest ? `Auto: nearest site — ${nearest.p.name} (${km(nearest.d)})` : 'Select site / project…'}</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.project_code} — {p.name}</option>)}
            </Select>
            <Button className="w-full !py-4 text-base" disabled={busy || ci.isLoading} onClick={() => act('in')}>{busy ? 'Getting location…' : '📍 Check in'}</Button>
          </div>
        )}
        {checkedIn && !checkedOut && <Button className="w-full !py-4 text-base" variant="danger" disabled={busy || co.isLoading} onClick={() => act('out')}>{busy ? 'Getting location…' : 'Check out'}</Button>}
      </div>

      {/* sharing card */}
      <div className="bg-white border border-[--line] rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div><div className="text-sm font-medium">Live location sharing</div><p className="text-xs text-[--steel]">Lets your manager see where you are on site. Shared only while this is on.</p></div>
          <button role="switch" aria-checked={gps.sharing} onClick={() => (gps.sharing ? gps.stop() : gps.start())}
            className={`w-12 h-7 rounded-full transition-colors relative flex-shrink-0 ${gps.sharing ? 'bg-[--green]' : 'bg-[--steel-light]'}`}>
            <span className={`absolute top-0.5 w-6 h-6 bg-white rounded-full transition-all ${gps.sharing ? 'left-[22px]' : 'left-0.5'}`} />
          </button>
        </div>
        {gps.error && <p className="text-xs text-[--rust]">{gps.error}</p>}
        {gps.sharing && (
          <div className="text-xs text-[--steel] space-y-0.5">
            <p>{gps.last ? <>● Last fix {Math.max(0, Math.round((Date.now() - gps.last.at) / 1000))} s ago · ±{Math.round(gps.last.accuracy ?? 0)} m{gps.battery != null ? ` · 🔋 ${gps.battery}%` : ''}</> : 'Waiting for GPS…'}</p>
            {gps.queued > 0 && <p>{gps.queued} point(s) waiting to upload{!navigator.onLine ? ' (offline — will sync)' : ''}</p>}
            <p>Keep this app open — browsers pause GPS when the screen is off.</p>
          </div>
        )}
      </div>

      {/* month summary */}
      {me.month && (
        <div className="bg-white border border-[--line] rounded-2xl p-5">
          <div className="text-sm font-medium mb-3">This month</div>
          <div className="grid grid-cols-4 text-center gap-2">
            {([['Present', me.month.present], ['Half', me.month.half_days], ['Late', me.month.late], ['Leave', me.month.paid_leave + me.month.unpaid_leave]] as const).map(([l, v]) => (
              <div key={l}><div className="font-display text-lg font-bold">{v}</div><div className="text-[11px] text-[--steel] uppercase">{l}</div></div>
            ))}
          </div>
          <p className="text-xs text-[--steel] mt-3">{me.month.worked_hours} h worked · {me.month.overtime_hours} h overtime{me.month.absent > 0 ? ` · ${me.month.absent} absent` : ''}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Link to="/hr" className="bg-white border border-[--line] rounded-xl p-3 text-sm text-center hover:bg-[--paper]">Leave & payslips</Link>
        <Link to="/dashboard/site-engineer" className="bg-white border border-[--line] rounded-xl p-3 text-sm text-center hover:bg-[--paper]">My site dashboard</Link>
      </div>

      {(me.recent?.length ?? 0) > 0 && (
        <div className="bg-white border border-[--line] rounded-2xl divide-y divide-[--line]">
          {me.recent!.slice(0, 7).map((a) => (
            <div key={a.id} className="flex items-center justify-between px-4 py-2.5 text-[13px]">
              <span>{a.date.slice(5, 10)}</span><span className="text-[--steel]">{a.check_in_at?.slice(11, 16) ?? '—'} → {a.check_out_at?.slice(11, 16) ?? '—'}</span>
              <span className="capitalize">{a.status.replace('_', ' ')}{a.is_late ? ' ⏰' : ''}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
