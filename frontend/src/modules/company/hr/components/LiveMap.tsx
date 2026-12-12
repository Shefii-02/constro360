import { useEffect, useMemo } from 'react';
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LiveResponse, LiveStaff, TrailResponse } from '../types/hr.types';

const COLORS = { online: '#1baf7a', idle: '#eda100', offline: '#8a94a3' } as const;
const initials = (n: string) => n.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();

function staffIcon(s: LiveStaff, selected: boolean) {
  const outside = s.duty === 'on_duty' && s.inside_geofence === false;
  const ring = outside ? '#c1440e' : '#ffffff';
  return L.divIcon({
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    html: `<div style="width:36px;height:36px;border-radius:50%;background:${COLORS[s.presence]};border:3px solid ${ring};box-shadow:0 1px 6px rgba(0,0,0,.35);
      display:flex;align-items:center;justify-content:center;color:#fff;font:600 12px Inter,sans-serif;${selected ? 'transform:scale(1.25);outline:3px solid #0e2a47;' : ''}">${initials(s.name)}</div>`,
  });
}

const siteIcon = L.divIcon({
  className: '', iconSize: [18, 18], iconAnchor: [9, 9],
  html: '<div style="width:18px;height:18px;background:#0e2a47;border:2px solid #fff;border-radius:4px;box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>',
});

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  const key = points.map((p) => p.join(',')).join('|');
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) map.setView(points[0], 16);
    else map.fitBounds(L.latLngBounds(points), { padding: [50, 50], maxZoom: 17 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  return null;
}

function FlyTo({ target }: { target: [number, number] | null }) {
  const map = useMap();
  useEffect(() => { if (target) map.flyTo(target, Math.max(map.getZoom(), 16), { duration: 0.6 }); }, [target, map]);
  return null;
}

const ago = (m: number) => (m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`);

export function LiveMap({ staff, sites, selectedId, onSelect, trail, height = 520, fit = true }: {
  staff: LiveStaff[]; sites: LiveResponse['sites']; selectedId?: number | null; onSelect?: (id: number) => void;
  trail?: TrailResponse['data']; height?: number; fit?: boolean;
}) {
  const selected = staff.find((s) => s.employee_id === selectedId);
  const trailPts = useMemo(() => (trail ?? []).map((p) => [Number(p.lat), Number(p.lng)] as [number, number]), [trail]);
  const fitPoints = useMemo(() => {
    if (trailPts.length) return trailPts;
    return [...staff.map((s) => [s.lat, s.lng] as [number, number]), ...sites.map((s) => [Number(s.site_latitude), Number(s.site_longitude)] as [number, number])];
  }, [staff, sites, trailPts]);

  return (
    <div className="rounded-xl overflow-hidden border border-[--line]" style={{ height }}>
      <MapContainer center={[20.5937, 78.9629]} zoom={5} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {fit && <FitBounds points={fitPoints} />}
        <FlyTo target={selected ? [selected.lat, selected.lng] : null} />

        {sites.map((s) => (
          <span key={s.id}>
            <Circle center={[Number(s.site_latitude), Number(s.site_longitude)]} radius={s.geofence_radius_m} pathOptions={{ color: '#0e2a47', weight: 1.5, fillOpacity: 0.07, dashArray: '4 4' }} />
            <Marker position={[Number(s.site_latitude), Number(s.site_longitude)]} icon={siteIcon}>
              <Popup><strong>{s.name}</strong><br />{s.project_code} · geofence {s.geofence_radius_m} m</Popup>
            </Marker>
          </span>
        ))}

        {trailPts.length > 1 && <Polyline positions={trailPts} pathOptions={{ color: '#2a78d6', weight: 4, opacity: 0.85 }} />}
        {trailPts.length > 0 && <Circle center={trailPts[0]} radius={6} pathOptions={{ color: '#1baf7a', fillOpacity: 1 }} />}
        {trailPts.length > 1 && <Circle center={trailPts[trailPts.length - 1]} radius={6} pathOptions={{ color: '#c1440e', fillOpacity: 1 }} />}

        {staff.map((s) => (
          <Marker key={s.employee_id} position={[s.lat, s.lng]} icon={staffIcon(s, s.employee_id === selectedId)} eventHandlers={{ click: () => onSelect?.(s.employee_id) }}>
            <Popup>
              <div className="text-[12.5px] leading-5">
                <div className="font-semibold text-[14px]">{s.name}</div>
                <div className="text-[--steel]">{[s.designation, s.department].filter(Boolean).join(' · ') || s.employee_code}</div>
                <div className="mt-1"><b style={{ color: COLORS[s.presence] }}>● {s.presence}</b> · {ago(s.minutes_ago)}</div>
                {s.project && <div>Site: {s.project}{s.distance_from_site_m != null && ` (${s.distance_from_site_m >= 1000 ? (s.distance_from_site_m / 1000).toFixed(1) + ' km' : s.distance_from_site_m + ' m'} away)`}</div>}
                {s.duty === 'on_duty' && s.inside_geofence === false && <div style={{ color: '#c1440e' }}>⚠ Outside site geofence</div>}
                <div>Duty: {s.duty.replace(/_/g, ' ')}{s.battery_pct != null && ` · 🔋 ${s.battery_pct}%`}{s.speed_kmh != null && s.speed_kmh > 1 && ` · ${s.speed_kmh} km/h`}</div>
                {s.phone && <a href={`tel:${s.phone}`} style={{ color: '#0e2a47' }}>📞 {s.phone}</a>}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
