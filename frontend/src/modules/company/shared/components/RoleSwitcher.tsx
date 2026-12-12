import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoleView } from '../utils/roleView';

/** Header dropdown: pick which role's workspace to show; the sidebar follows. */
export function RoleSwitcher() {
  const { view, views, select, canSwitch } = useRoleView();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const chip = (
    <>
      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: view.dot }} />
      <span className="hidden sm:inline text-[11px] text-[--steel] font-mono uppercase tracking-wide">View as</span>
      <span className="text-[13px] font-semibold text-[--ink] truncate max-w-[130px]">{view.label}</span>
    </>
  );

  if (!canSwitch) {
    return <div className="flex items-center gap-2 px-3 h-9 rounded-lg border border-[--line] bg-[--paper]">{chip}</div>;
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Switch role view"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 px-3 h-9 rounded-lg border border-[--line] bg-white hover:bg-[--paper] transition-colors"
      >
        {chip}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5 text-[--steel]"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && (
        <ul role="listbox" className="absolute right-0 mt-2 w-72 max-h-[70vh] overflow-y-auto bg-white border border-[--line] rounded-xl shadow-lg z-50 py-1">
          {views.map((v) => (
            <li key={v.key} role="option" aria-selected={v.key === view.key}>
              <button
                type="button"
                onClick={() => { select(v.key); setOpen(false); navigate(v.home); }}
                className={`w-full flex items-start gap-3 px-3 py-2 text-left hover:bg-[--paper] ${v.key === view.key ? 'bg-[--paper]' : ''}`}
              >
                <span className="w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0" style={{ background: v.dot }} />
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold text-[--ink]">{v.label}</span>
                  <span className="block text-[11px] text-[--steel]">{v.hint}</span>
                </span>
                {v.key === view.key && <span className="ml-auto text-[--green] text-sm">✓</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
