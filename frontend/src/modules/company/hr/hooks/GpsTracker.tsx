import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSendPingsMutation } from '../api/hrApi';

/**
 * Browser-side GPS tracker. Lives above the router so sharing keeps going while
 * the user moves between pages. Points are batched (every ~30 s) and queued in
 * localStorage when offline. A web page can only read GPS while it is open — for
 * all-day tracking staff keep the installed PWA open (we also hold a screen
 * wake-lock where the browser supports it).
 */
interface Fix { lat: number; lng: number; accuracy?: number; speed?: number; battery?: number; recorded_at: string }
interface TrackerState {
  sharing: boolean; supported: boolean; error: string | null; last: (Fix & { at: number }) | null; queued: number; battery: number | null;
  start: () => void; stop: () => void; getFix: () => Promise<GeolocationPosition>;
}

const KEY = 'gps_sharing';
const QKEY = 'gps_queue';
const FLUSH_MS = 30_000;
const MIN_MOVE_M = 20;
const MAX_GAP_MS = 60_000;

const Ctx = createContext<TrackerState | null>(null);
export const useGpsTracker = () => useContext(Ctx) as TrackerState;

const readQueue = (): Fix[] => { try { return JSON.parse(localStorage.getItem(QKEY) ?? '[]'); } catch { return []; } };
const writeQueue = (q: Fix[]) => { try { localStorage.setItem(QKEY, JSON.stringify(q.slice(-500))); } catch { /* storage full */ } };

function metres(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function GpsTrackerProvider({ children }: { children: ReactNode }) {
  const [send] = useSendPingsMutation();
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<TrackerState['last']>(null);
  const [queued, setQueued] = useState(() => readQueue().length);
  const [battery, setBattery] = useState<number | null>(null);
  const watchId = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const lock = useRef<{ release: () => Promise<void> } | null>(null);
  const lastSaved = useRef<{ lat: number; lng: number; at: number } | null>(null);
  const batteryRef = useRef<number | null>(null);
  const supported = typeof navigator !== 'undefined' && 'geolocation' in navigator;

  const flush = useCallback(async () => {
    const q = readQueue();
    if (!q.length || !navigator.onLine) return;
    writeQueue([]);
    setQueued(0);
    try {
      for (let i = 0; i < q.length; i += 100) await send({ points: q.slice(i, i + 100) }).unwrap();
    } catch {
      writeQueue([...q, ...readQueue()]);
      setQueued(readQueue().length);
    }
  }, [send]);

  const onPos = useCallback((p: GeolocationPosition) => {
    const fix: Fix = {
      lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy ?? undefined,
      speed: p.coords.speed ?? undefined, battery: batteryRef.current ?? undefined, recorded_at: new Date(p.timestamp).toISOString(),
    };
    setError(null);
    setLast({ ...fix, at: Date.now() });
    const prev = lastSaved.current;
    if (!prev || metres(prev, fix) >= MIN_MOVE_M || Date.now() - prev.at >= MAX_GAP_MS) {
      lastSaved.current = { lat: fix.lat, lng: fix.lng, at: Date.now() };
      const q = [...readQueue(), fix];
      writeQueue(q);
      setQueued(q.length);
    }
  }, []);

  const onErr = useCallback((e: GeolocationPositionError) => {
    setError(e.code === 1 ? 'Location permission denied. Allow location access in your browser settings.' : e.code === 2 ? 'Location unavailable — check GPS / network.' : 'Location request timed out.');
  }, []);

  const stop = useCallback(() => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    lock.current?.release().catch(() => undefined);
    lock.current = null;
    void flush();
    setSharing(false);
    try { localStorage.setItem(KEY, '0'); } catch { /* ignore */ }
  }, [flush]);

  const start = useCallback(() => {
    if (!supported) { setError('This device/browser has no GPS support.'); return; }
    if (watchId.current !== null) return;
    watchId.current = navigator.geolocation.watchPosition(onPos, onErr, { enableHighAccuracy: true, maximumAge: 10_000, timeout: 25_000 });
    timer.current = setInterval(() => { void flush(); }, FLUSH_MS);
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock?.request('screen').then((l) => { lock.current = l; }).catch(() => undefined);
    setSharing(true);
    try { localStorage.setItem(KEY, '1'); } catch { /* ignore */ }
  }, [supported, onPos, onErr, flush]);

  const getFix = useCallback(() => new Promise<GeolocationPosition>((resolve, reject) => {
    if (!supported) return reject(new Error('This device has no GPS support.'));
    navigator.geolocation.getCurrentPosition(resolve, (e) => reject(new Error(e.code === 1 ? 'Location permission denied. Allow location access to continue.' : 'Could not get your location. Move to an open area and retry.')), { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 });
  }), [supported]);

  // battery level (where supported)
  useEffect(() => {
    const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number; addEventListener: (e: string, cb: () => void) => void }> };
    nav.getBattery?.().then((b) => {
      const upd = () => { batteryRef.current = Math.round(b.level * 100); setBattery(batteryRef.current); };
      upd(); b.addEventListener('levelchange', upd);
    }).catch(() => undefined);
  }, []);

  // resume after reload, flush when back online / tab hidden
  useEffect(() => {
    if (localStorage.getItem(KEY) === '1') start();
    const online = () => { void flush(); };
    const vis = () => { if (document.visibilityState === 'visible' && localStorage.getItem(KEY) === '1' && watchId.current === null) start(); };
    window.addEventListener('online', online);
    document.addEventListener('visibilitychange', vis);
    return () => { window.removeEventListener('online', online); document.removeEventListener('visibilitychange', vis); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo(() => ({ sharing, supported, error, last, queued, battery, start, stop, getFix }), [sharing, supported, error, last, queued, battery, start, stop, getFix]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
