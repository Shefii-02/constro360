import { useEffect, useRef, useState } from 'react';

/** Draw-your-signature canvas (mouse / touch / pen). `onChange` receives a PNG data URL, or null when empty. */
export function SignaturePad({ onChange, height = 160 }: { onChange: (dataUrl: string | null) => void; height?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [empty, setEmpty] = useState(true);

  useEffect(() => {
    const c = ref.current!;
    const dpr = window.devicePixelRatio || 1;
    const w = c.parentElement!.clientWidth;
    c.width = w * dpr; c.height = height * dpr; c.style.width = `${w}px`; c.style.height = `${height}px`;
    const ctx = c.getContext('2d')!;
    ctx.scale(dpr, dpr); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0e2a47';
  }, [height]);

  const pos = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const down = (e: React.PointerEvent) => { ref.current!.setPointerCapture(e.pointerId); drawing.current = true; last.current = pos(e); };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current || !last.current) return;
    const p = pos(e); const ctx = ref.current!.getContext('2d')!;
    ctx.beginPath(); ctx.moveTo(last.current.x, last.current.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last.current = p;
    if (empty) setEmpty(false);
  };
  const up = () => { if (!drawing.current) return; drawing.current = false; last.current = null; onChange(ref.current!.toDataURL('image/png')); };
  const clear = () => { const c = ref.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); setEmpty(true); onChange(null); };

  return (
    <div>
      <div className="relative border-2 border-dashed border-[--line] rounded-lg bg-white touch-none">
        <canvas ref={ref} className="rounded-lg cursor-crosshair" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} />
        {empty && <span className="absolute inset-0 flex items-center justify-center text-sm text-[--steel-light] pointer-events-none">Sign here</span>}
        <div className="absolute left-4 right-4 bottom-8 border-b border-[--line] pointer-events-none" />
      </div>
      <button type="button" onClick={clear} className="text-xs text-[--steel] hover:text-[--rust] mt-1">Clear</button>
    </div>
  );
}
