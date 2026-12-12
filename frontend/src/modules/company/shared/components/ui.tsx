import { Children, cloneElement, isValidElement, useId } from 'react';
import type { ButtonHTMLAttributes, InputHTMLAttributes, LabelHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import type { DragEvent, MouseEvent } from 'react';

/**
 * Constro360 shared UI kit.
 * One file, no new dependencies — every module imports these instead of
 * hand-rolling Tailwind strings, so the whole app stays visually consistent.
 * Colors/fonts come from the CSS variables defined in src/index.css.
 */

/* ---------------------------------- Card ---------------------------------- */

export function Card({
  children,
  className = '',
  padded = true,
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <div
      className={`bg-white rounded-xl ${padded ? 'p-5' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  meta,
  action,
}: {
  title: ReactNode;
  meta?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div>
        <h3 className="font-display text-[15px] font-semibold text-[--ink]">{title}</h3>
        {meta && <p className="font-mono text-[10.5px] text-[--steel] mt-0.5">{meta}</p>}
      </div>
      {action}
    </div>
  );
}

/* --------------------------------- Buttons --------------------------------- */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  variant = 'primary',
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  const base =
    'inline-flex items-center gap-2 justify-center font-medium text-sm px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-[--navy] text-white hover:bg-[--navy-deep]',
    secondary: 'bg-white text-[--ink] border border-[--line] hover:bg-[--paper]',
    ghost: 'text-[--navy] hover:bg-[--paper]',
    danger: 'text-[--rust] hover:bg-[--rust-bg]',
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

/* ---------------------------------- Badge ---------------------------------- */

type BadgeTone = 'neutral' | 'green' | 'amber' | 'rust' | 'navy';

const badgeTones: Record<BadgeTone, string> = {
  neutral: 'bg-[--paper] text-[--steel] border border-[--line]',
  green: 'bg-[--green-bg] text-[--green]',
  amber: 'bg-[--amber-bg] text-[--amber-dark]',
  rust: 'bg-[--rust-bg] text-[--rust]',
  navy: 'bg-[#e7ecf2] text-[--navy]',
};

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`font-mono text-[10.5px] px-2 py-0.5 rounded-full inline-flex items-center gap-1 whitespace-nowrap ${badgeTones[tone]}`}
    >
      {children}
    </span>
  );
}

/** Maps common lifecycle-ish status strings to a sensible badge tone. Falls back to neutral. */
export function statusTone(status?: string | null): BadgeTone {
  if (!status) return 'neutral';
  const s = status.toLowerCase();
  if (['approved', 'active', 'completed', 'paid', 'won', 'in_stock', 'passed', 'available'].some((k) => s.includes(k)))
    return 'green';
  if (['pending', 'in_progress', 'review', 'draft', 'partial', 'processing', 'ordered'].some((k) => s.includes(k)))
    return 'amber';
  if (['rejected', 'overdue', 'failed', 'lost', 'cancelled', 'blocked', 'out_of_stock', 'low_stock'].some((k) => s.includes(k)))
    return 'rust';
  return 'navy';
}

export function StatusBadge({ status }: { status?: string | null }) {
  if (!status) return <span className="text-[--steel]">—</span>;
  return <Badge tone={statusTone(status)}>{status.replace(/_/g, ' ')}</Badge>;
}

/* ---------------------------------- Inputs ---------------------------------- */

const fieldBase =
  'w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white text-[--ink] placeholder:text-[--steel-light] outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow';

export function Field({
  label,
  htmlFor,
  children,
  hint,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
  hint?: string;
}) {
  // Link the label to its control: reuse the control's own id, else generate one.
  const generated = useId();
  let controlId = htmlFor;
  let content = children;
  if (!controlId) {
    let done = false;
    content = Children.map(children, (c) => {
      if (done || !isValidElement<{ id?: string }>(c)) return c;
      done = true;
      controlId = c.props.id ?? generated;
      return c.props.id ? c : cloneElement(c, { id: controlId });
    });
  }

  return (
    <div>
      <label htmlFor={controlId} className="block text-xs font-semibold text-[--steel] mb-1.5 uppercase tracking-wide">
        {label}
      </label>
      {content}
      {hint && <p className="text-[11px] text-[--steel] mt-1">{hint}</p>}
    </div>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${fieldBase} ${props.className ?? ''}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${fieldBase} ${props.className ?? ''}`} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${fieldBase} ${props.className ?? ''}`} />;
}

export function FormLabel(props: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label {...props} className={`block text-xs font-semibold text-[--steel] mb-1.5 uppercase tracking-wide ${props.className ?? ''}`} />;
}

/* ------------------------------- Page chrome ------------------------------- */

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="font-display text-[22px] font-semibold text-[--ink]">{title}</h1>
        {subtitle && <p className="text-[13px] text-[--steel] mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/* --------------------------------- States --------------------------------- */

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 p-6 text-sm text-[--steel]">
      <span className="w-3.5 h-3.5 rounded-full border-2 border-[--line] border-t-[--navy] animate-spin" />
      {label}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="p-4 rounded-lg bg-[--rust-bg] text-[--rust] text-sm flex items-start gap-2">
      <span className="font-mono text-xs mt-0.5">⚠</span>
      {message}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="p-10 text-center border border-dashed border-[--line] rounded-xl">
      <p className="text-sm font-medium text-[--ink]">{title}</p>
      {hint && <p className="text-xs text-[--steel] mt-1">{hint}</p>}
    </div>
  );
}

export function NotAvailableState({ feature }: { feature: string }) {
  return (
    <div className="p-10 text-center max-w-md mx-auto mt-10">
      <div className="w-11 h-11 rounded-lg bg-[--amber-bg] text-[--amber-dark] flex items-center justify-center mx-auto mb-4 font-display font-semibold">
        !
      </div>
      <p className="text-sm font-medium text-[--ink]">{feature} isn't available on your current plan or role.</p>
      <p className="text-xs text-[--steel] mt-1">Contact your admin if you believe this is a mistake.</p>
    </div>
  );
}

/* ---------------------------------- Table ---------------------------------- */

export function Table({ children }: { children: ReactNode }) {
  return (
    // overflow-x-auto -mx-5
    <div className="min-h-[500px]">
      <table className="w-full p-4 text-sm border-collapse bg-white border border-[--line] rounded-xl min-w-[640px]">{children}</table>
    </div>
  );
}

export function Thead({ children }: { children: ReactNode }) {
  return <thead>{children}</thead>;
}

export function Tbody({ children }: { children: ReactNode }) {
  return <tbody>{children}</tbody>;
}

export function Th({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <th className={`text-left font-mono text-[10.5px] uppercase tracking-wide text-[--steel] font-medium py-2.5 px-5 border-b border-[--line] ${className}`}>
      {children}
    </th>
  );
}

export function Td({
  children,
  className = '',
  onClick,
  colSpan,
}: {
  children?: ReactNode;
  className?: string;
  onClick?: (e: MouseEvent<HTMLTableCellElement>) => void;
  colSpan?: number;
}) {
  return (
    <td
      onClick={onClick}
      colSpan={colSpan}
      className={`py-3 px-5 border-b border-[--line] text-[13px] text-[--ink] ${className}`}
    >
      {children}
    </td>
  );
}

export function Tr({
  children,
  onClick,
  className = '',
  draggable,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: {
  children: ReactNode;
  onClick?: (e: MouseEvent<HTMLTableRowElement>) => void;
  className?: string;
  draggable?: boolean;
  onDragStart?: (e: DragEvent<HTMLTableRowElement>) => void;
  onDragOver?: (e: DragEvent<HTMLTableRowElement>) => void;
  onDrop?: (e: DragEvent<HTMLTableRowElement>) => void;
  onDragEnd?: (e: DragEvent<HTMLTableRowElement>) => void;
}) {
  return (
    <tr
      onClick={onClick}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={`${onClick ? 'cursor-pointer hover:bg-[--paper]' : ''} ${draggable ? 'active:cursor-grabbing' : ''} transition-colors ${className}`}
    >
      {children}
    </tr>
  );
}
/* --------------------------------- Stat card --------------------------------- */

export function StatCard({
  label,
  value,
  delta,
  deltaTone = 'green',
  tone = 'navy',
}: {
  label: string;
  value: ReactNode;
  delta?: string;
  deltaTone?: 'green' | 'rust';
  tone?: 'navy' | 'amber' | 'green' | 'rust';
}) {
  const iconTone: Record<string, string> = {
    navy: 'bg-[#e7ecf2] text-[--navy]',
    amber: 'bg-[--amber-bg] text-[--amber-dark]',
    green: 'bg-[--green-bg] text-[--green]',
    rust: 'bg-[--rust-bg] text-[--rust]',
  };
  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-semibold ${iconTone[tone]}`}>
          ●
        </span>
        {delta && (
          <span
            className={`font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded-full ${deltaTone === 'green' ? 'text-[--green] bg-[--green-bg]' : 'text-[--rust] bg-[--rust-bg]'
              }`}
          >
            {delta}
          </span>
        )}
      </div>
      <div className="font-display text-2xl font-bold text-[--ink] leading-none">{value}</div>
      <div className="text-xs text-[--steel] mt-1.5">{label}</div>
    </Card>
  );
}

