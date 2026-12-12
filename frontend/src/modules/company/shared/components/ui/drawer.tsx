import { useEffect, useState, type ReactNode } from 'react';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  /** Panel width at `sm`+. Full-width below that. */
  widthClassName?: string;
}

const TRANSITION_MS = 200;

/**
 * Right-side sliding panel, shared across all forms (leads, BOQs, contractors,
 * etc.) so create/edit flows look and behave the same everywhere.
 *
 * Stays mounted for one transition tick after `open` goes false so the
 * close animation can finish, then unmounts its children — avoids paying
 * for the form's mount cost (data fetches, etc.) while the drawer is shut.
 *
 * Closes on backdrop click or Escape, and locks background scroll while open.
 */
export function Drawer({ open, onClose, title, description, children, widthClassName = 'w-full sm:w-[480px]' }: DrawerProps) {
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const timer = setTimeout(() => setMounted(false), TRANSITION_MS);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
      <div
        className={`absolute inset-0 bg-black/40 transition-opacity duration-200 ease-out ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`absolute inset-y-0 right-0 ${widthClassName} bg-white flex flex-col shadow-[-8px_0_32px_rgba(10,20,35,0.18)] transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {(title || description) && (
          <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[--line]">
            <div className="min-w-0">
              {title && <h2 className="text-[16px] font-display font-semibold text-[--ink]">{title}</h2>}
              {description && <p className="mt-1 text-[13px] text-[--steel] leading-snug">{description}</p>}
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex-shrink-0 rounded-md flex items-center justify-center text-[--steel] hover:text-[--ink] hover:bg-[--paper] transition-colors"
              aria-label="Close"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}