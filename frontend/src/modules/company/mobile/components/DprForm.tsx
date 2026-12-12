import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useGetDprPrefillQuery, useSubmitDprMutation, useUploadDprPhotoMutation } from '../api/mobileApi';
import { useGetMaterialsQuery } from '../../material-management/materials/api/materialMasterApi';
import { HINDRANCE_TYPES, WEATHER_OPTIONS, type DprHindranceInput, type DprMaterialInput } from '../types/mobile.types';
import { isoDate } from '../../shared/utils/format';

const input =
  'mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow';
const label = 'block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1';

interface Photo {
  file: File;
  preview: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  capturedAt: string;
}

function getPosition(): Promise<GeolocationPosition | null> {
  if (!('geolocation' in navigator)) return Promise.resolve(null);
  return new Promise((resolve) => navigator.geolocation.getCurrentPosition(resolve, () => resolve(null), { enableHighAccuracy: true, timeout: 8000 }));
}

/**
 * The daily site report: weather, who was on site, materials used, what held
 * work up, and geotagged photos. Submitted in one go; photos upload right after.
 */
export function DprForm({ projectId, onSubmitted }: { projectId: number; onSubmitted?: () => void }) {
  const [submitDpr, { isLoading, error }] = useSubmitDprMutation();
  const [uploadPhoto] = useUploadDprPhotoMutation();
  const { data: catalogue } = useGetMaterialsQuery({ per_page: 100 } as never);

  const [date, setDate] = useState(isoDate());
  const { data: prefill } = useGetDprPrefillQuery({ project_id: projectId, date });

  const [weather, setWeather] = useState('');
  const [temperature, setTemperature] = useState('');
  const [labourCount, setLabourCount] = useState('');
  const [progress, setProgress] = useState('');
  const [issues, setIssues] = useState('');
  const [nextPlan, setNextPlan] = useState('');
  const [materials, setMaterials] = useState<(DprMaterialInput & { key: number })[]>([]);
  const [hindrances, setHindrances] = useState<(DprHindranceInput & { key: number })[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const touchedLabour = useRef(false);
  const keySeq = useRef(0);

  // Suggest the crew size from attendance until the engineer types their own number.
  useEffect(() => {
    if (prefill && !touchedLabour.current) setLabourCount(prefill.labour_count ? String(prefill.labour_count) : '');
  }, [prefill]);

  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.preview)), []); // eslint-disable-line react-hooks/exhaustive-deps

  const nextKey = () => ++keySeq.current;

  function fillFromStock() {
    if (!prefill) return;
    setMaterials(prefill.materials.map((m) => ({ key: nextKey(), material_id: m.material_id, name: m.name, unit: m.unit ?? '', quantity: Number(m.quantity) })));
  }

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    const pos = await getPosition();
    const added: Photo[] = Array.from(files).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      latitude: pos?.coords.latitude,
      longitude: pos?.coords.longitude,
      accuracy: pos?.coords.accuracy,
      capturedAt: new Date().toISOString(),
    }));
    setPhotos((p) => [...p, ...added]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus(null);
    const dpr = await submitDpr({
      project_id: projectId,
      report_date: date,
      weather: weather || undefined,
      temperature_c: temperature ? Number(temperature) : undefined,
      labour_count: labourCount ? Number(labourCount) : 0,
      progress_summary: progress || undefined,
      issues_summary: issues || undefined,
      next_day_plan: nextPlan || undefined,
      materials: materials.filter((m) => m.name.trim() && m.quantity > 0).map(({ key: _k, ...m }) => m),
      hindrances: hindrances.filter((h) => h.description.trim()).map(({ key: _k, ...h }) => h),
    }).unwrap();

    let failed = 0;
    for (const p of photos) {
      const fd = new FormData();
      fd.append('project_id', String(projectId));
      fd.append('related_type', 'dpr');
      fd.append('related_id', String(dpr.id));
      fd.append('file', p.file);
      fd.append('captured_at', p.capturedAt);
      if (p.latitude !== undefined) fd.append('latitude', String(p.latitude));
      if (p.longitude !== undefined) fd.append('longitude', String(p.longitude));
      if (p.accuracy !== undefined) fd.append('accuracy_m', String(Math.round(p.accuracy)));
      try {
        await uploadPhoto(fd).unwrap();
      } catch {
        failed++;
      }
    }
    if (failed) {
      setStatus(`Report submitted, but ${failed} photo${failed > 1 ? 's' : ''} failed to upload.`);
      return;
    }
    onSubmitted?.();
  }

  const errData = (error as { data?: { message?: string; errors?: Record<string, string[]> } } | undefined)?.data;
  const errText = errData?.errors ? Object.values(errData.errors).flat()[0] : errData?.message;

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-2xl bg-white border border-[--line] rounded-xl p-5 blueprint-card">
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="dpr-date" className={label}>Report date</label>
          <input id="dpr-date" type="date" required max={isoDate()} value={date} onChange={(e) => { setDate(e.target.value); touchedLabour.current = false; }} className={input} />
        </div>
        <div>
          <label htmlFor="dpr-weather" className={label}>Weather</label>
          <select id="dpr-weather" value={weather} onChange={(e) => setWeather(e.target.value)} className={input}>
            <option value="">Select…</option>
            {WEATHER_OPTIONS.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="dpr-temp" className={label}>Temperature (°C)</label>
          <input id="dpr-temp" type="number" step="0.1" min={-20} max={60} value={temperature} onChange={(e) => setTemperature(e.target.value)} className={input} />
        </div>
      </div>

      <div>
        <label htmlFor="dpr-labour" className={label}>Labour on site</label>
        <input id="dpr-labour" type="number" min={0} value={labourCount} onChange={(e) => { touchedLabour.current = true; setLabourCount(e.target.value); }} className={input} />
        {prefill && <p className="text-[11px] text-[--steel] mt-1">{prefill.labour_count} marked present in attendance for this date.</p>}
      </div>

      <div>
        <label htmlFor="dpr-progress" className={label}>Work done today</label>
        <textarea id="dpr-progress" value={progress} onChange={(e) => setProgress(e.target.value)} rows={3} className={input} />
      </div>

      <fieldset className="space-y-2">
        <div className="flex items-center justify-between">
          <legend className={label}>Materials used</legend>
          <div className="flex gap-3 text-xs">
            {!!prefill?.materials.length && <button type="button" onClick={fillFromStock} className="text-[--navy] hover:underline">Fill from stock issued ({prefill.materials.length})</button>}
            <button type="button" onClick={() => setMaterials((m) => [...m, { key: nextKey(), name: '', quantity: 0, unit: '' }])} className="text-[--navy] hover:underline">+ Add</button>
          </div>
        </div>
        {materials.map((m) => (
          <div key={m.key} className="grid grid-cols-[1fr_90px_80px_auto] gap-2 items-center">
            <div>
              <input
                aria-label="Material"
                list="dpr-material-list"
                value={m.name}
                onChange={(e) => {
                  const hit = catalogue?.data.find((c) => c.name === e.target.value);
                  setMaterials((rows) => rows.map((r) => (r.key === m.key ? { ...r, name: e.target.value, material_id: hit?.id ?? null, unit: hit?.unit ?? r.unit } : r)));
                }}
                placeholder="Material"
                className={input.replace('mt-1.5 ', '')}
              />
            </div>
            <input aria-label="Quantity" type="number" min={0} step="any" value={m.quantity || ''} onChange={(e) => setMaterials((rows) => rows.map((r) => (r.key === m.key ? { ...r, quantity: Number(e.target.value) } : r)))} placeholder="Qty" className={input.replace('mt-1.5 ', '')} />
            <input aria-label="Unit" value={m.unit ?? ''} onChange={(e) => setMaterials((rows) => rows.map((r) => (r.key === m.key ? { ...r, unit: e.target.value } : r)))} placeholder="Unit" className={input.replace('mt-1.5 ', '')} />
            <button type="button" aria-label="Remove material" onClick={() => setMaterials((rows) => rows.filter((r) => r.key !== m.key))} className="text-[--rust] px-2">✕</button>
          </div>
        ))}
        <datalist id="dpr-material-list">{catalogue?.data.map((c) => <option key={c.id} value={c.name} />)}</datalist>
        {!materials.length && <p className="text-xs text-[--steel]">None recorded.</p>}
      </fieldset>

      <fieldset className="space-y-2">
        <div className="flex items-center justify-between">
          <legend className={label}>Hindrances</legend>
          <button type="button" onClick={() => setHindrances((h) => [...h, { key: nextKey(), type: 'weather', description: '', hours_lost: 0 }])} className="text-xs text-[--navy] hover:underline">+ Add</button>
        </div>
        {hindrances.map((h) => (
          <div key={h.key} className="grid grid-cols-[150px_1fr_80px_auto] gap-2 items-center">
            <select aria-label="Hindrance type" value={h.type} onChange={(e) => setHindrances((rows) => rows.map((r) => (r.key === h.key ? { ...r, type: e.target.value } : r)))} className={input.replace('mt-1.5 ', '')}>
              {HINDRANCE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <input aria-label="What happened" value={h.description} onChange={(e) => setHindrances((rows) => rows.map((r) => (r.key === h.key ? { ...r, description: e.target.value } : r)))} placeholder="What held work up?" className={input.replace('mt-1.5 ', '')} />
            <input aria-label="Hours lost" type="number" min={0} max={24} step="0.5" value={h.hours_lost || ''} onChange={(e) => setHindrances((rows) => rows.map((r) => (r.key === h.key ? { ...r, hours_lost: Number(e.target.value) } : r)))} placeholder="Hrs" className={input.replace('mt-1.5 ', '')} />
            <button type="button" aria-label="Remove hindrance" onClick={() => setHindrances((rows) => rows.filter((r) => r.key !== h.key))} className="text-[--rust] px-2">✕</button>
          </div>
        ))}
        {!hindrances.length && <p className="text-xs text-[--steel]">No hindrances.</p>}
      </fieldset>

      <div>
        <label htmlFor="dpr-issues" className={label}>Other issues</label>
        <textarea id="dpr-issues" value={issues} onChange={(e) => setIssues(e.target.value)} rows={2} className={input} />
      </div>
      <div>
        <label htmlFor="dpr-next" className={label}>Plan for tomorrow</label>
        <textarea id="dpr-next" value={nextPlan} onChange={(e) => setNextPlan(e.target.value)} rows={2} className={input} />
      </div>

      <div>
        <label htmlFor="dpr-photos" className={label}>Photos</label>
        <input id="dpr-photos" type="file" accept="image/*" capture="environment" multiple onChange={(e) => { void addPhotos(e.target.files); e.target.value = ''; }} className="text-sm" />
        <p className="text-[11px] text-[--steel] mt-1">Each photo is tagged with this device's location when you allow it.</p>
        {!!photos.length && (
          <div className="mt-2 grid grid-cols-3 sm:grid-cols-5 gap-2">
            {photos.map((p, i) => (
              <div key={p.preview} className="relative">
                <img src={p.preview} alt={`Site photo ${i + 1}`} className="h-20 w-full object-cover rounded-lg border border-[--line]" />
                <span className={`absolute left-1 bottom-1 text-[10px] px-1 rounded ${p.latitude !== undefined ? 'bg-[--green] text-white' : 'bg-black/60 text-white'}`}>{p.latitude !== undefined ? '📍 tagged' : 'no location'}</span>
                <button type="button" aria-label="Remove photo" onClick={() => { URL.revokeObjectURL(p.preview); setPhotos((all) => all.filter((x) => x !== p)); }} className="absolute right-1 top-1 bg-black/60 text-white rounded-full w-5 h-5 text-xs leading-5">✕</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {(errText || status) && <p className="text-sm text-[--rust]">{status ?? errText}</p>}
      {prefill?.already_submitted && <p className="text-sm text-[--amber]">You already submitted a report for this date.</p>}

      <button type="submit" disabled={isLoading} className="bg-[--navy] hover:bg-[--navy-deep] text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors w-full">
        {isLoading ? 'Submitting…' : 'Submit Daily Report'}
      </button>
    </form>
  );
}
