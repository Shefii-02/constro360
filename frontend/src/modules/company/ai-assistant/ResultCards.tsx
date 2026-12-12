import { Link } from 'react-router-dom';
import type { AiResult } from './aiClient';

/** Renders tool results (KPI blocks and tables) under an assistant message. */
export function ResultCards({ results, compact = false, onNavigate }: { results?: AiResult[]; compact?: boolean; onNavigate?: () => void }) {
  if (!results?.length) return null;
  return (
    <div className="space-y-2 mt-2">
      {results.map((r, i) => (
        <div key={i} className="bg-white border border-[--line] rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 bg-[--paper] border-b border-[--line]">
            <span className="text-[12.5px] font-semibold text-[--ink]">{r.title}{r.kind === 'table' && r.count != null ? ` · ${r.count}` : ''}</span>
            {r.link && <Link to={r.link} onClick={onNavigate} className="text-[11.5px] text-[--navy] font-medium hover:underline">Open →</Link>}
          </div>
          {r.kind === 'kpis' && (
            <div className={`grid ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'} gap-px bg-[--line]`}>
              {r.kpis?.map((k, j) => (
                <div key={j} className="bg-white px-3 py-2"><div className="text-[10.5px] font-mono uppercase text-[--steel] leading-tight">{k.label}</div><div className="text-[14px] font-semibold text-[--ink] break-words">{String(k.value)}</div></div>
              ))}
            </div>
          )}
          {r.kind === 'table' && r.rows && r.rows.length > 0 && r.columns && (
            <div className="overflow-x-auto max-h-64">
              <table className="w-full text-[12px]">
                <thead><tr>{Object.values(r.columns).map((c) => <th key={c} className="text-left px-3 py-1.5 font-semibold text-[--steel] whitespace-nowrap border-b border-[--line]">{c}</th>)}</tr></thead>
                <tbody>{r.rows.map((row, k) => (
                  <tr key={k} className="odd:bg-white even:bg-[--paper]/50">
                    {Object.keys(r.columns!).map((c) => <td key={c} className="px-3 py-1.5 whitespace-nowrap text-[--ink]">{String(row[c] ?? '—')}</td>)}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          {(r.note || (r.kind === 'table' && !r.rows?.length)) && <p className="px-3 py-2 text-[12px] text-[--steel]">{r.note ?? 'No records found.'}</p>}
        </div>
      ))}
    </div>
  );
}

/** Tiny markdown subset: **bold**, bullet lists, paragraphs. */
export function RichText({ text }: { text: string }) {
  const inline = (s: string) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>));
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-1.5">
      {blocks.map((b, i) => {
        const lines = b.split('\n');
        if (lines.every((l) => /^\s*[-•*]\s+/.test(l))) return <ul key={i} className="list-disc pl-5 space-y-0.5">{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*[-•*]\s+/, ''))}</li>)}</ul>;
        return <p key={i}>{lines.map((l, j) => <span key={j}>{inline(l.replace(/^#+\s*/, ''))}{j < lines.length - 1 && <br />}</span>)}</p>;
      })}
    </div>
  );
}
