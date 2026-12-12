import { useMemo, useState, type DragEvent } from 'react';
import {
  useBulkDocumentsMutation, useCreateFolderMutation, useDeleteFolderMutation, useGetDmsMetaQuery, useGetDocumentsQuery, useGetFoldersQuery, useUpdateFolderMutation,
} from '../api/dmsApi';
import type { DocRow, Folder } from '../types/dms.types';
import { DocumentDrawer, statusTone } from './DocumentDrawer';
import { UploadModal } from './UploadModal';
import { Badge, Button, EmptyState, ErrorState, Input, LoadingState, Select } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { humanize } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';
import { fileIcon, fileSize } from '../lib/fileActions';

type Sel = number | 'all' | 'none';

export function LibraryTab({ projectId }: { projectId?: number }) {
  const { data: fl } = useGetFoldersQuery({ project_id: projectId });
  const [sel, setSel] = useState<Sel>('all');
  const [filter, setFilter] = useState({ search: '', category: '', status: '', expiring: false });
  const [view, setView] = useState<'list' | 'grid'>('list');
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<number[]>([]);
  const [openId, setOpenId] = useState<number | null>(null);
  const [upload, setUpload] = useState<File[] | null>(null);
  const [moveOpen, setMoveOpen] = useState(false);
  const [over, setOver] = useState(false);
  const { data: meta } = useGetDmsMetaQuery();
  const { data, isLoading, isError } = useGetDocumentsQuery({ project_id: projectId, folder_id: sel === 'all' ? undefined : sel, category: filter.category, status: filter.status, search: filter.search, expiring: filter.expiring, page });
  const [bulk] = useBulkDocumentsMutation();
  const [createFolder] = useCreateFolderMutation();
  const [renameFolder] = useUpdateFolderMutation();
  const [delFolder] = useDeleteFolderMutation();

  const folders = fl?.data ?? [];
  const current = typeof sel === 'number' ? folders.find((f) => f.id === sel) : undefined;
  const reset = (p: Partial<typeof filter>) => { setFilter({ ...filter, ...p }); setPage(1); };
  const toggle = (id: number) => setPicked((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files.length) setUpload(Array.from(e.dataTransfer.files)); };

  return (
    <div className="grid lg:grid-cols-[250px_1fr] gap-5">
      <aside className="space-y-2">
        <div className="bg-white border border-[--line] rounded-xl p-2 text-[13px]">
          <TreeRow label="All documents" active={sel === 'all'} onClick={() => { setSel('all'); setPage(1); }} icon="🗂" />
          <TreeRow label="Unfiled" count={fl?.unfiled} active={sel === 'none'} onClick={() => { setSel('none'); setPage(1); }} icon="📄" />
          <Tree folders={folders} parent={null} depth={0} sel={sel} onSel={(id) => { setSel(id); setPage(1); }} />
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => { const n = prompt('New folder name'); if (n) runWithToast(() => createFolder({ name: n, parent_id: typeof sel === 'number' ? sel : null, project_id: projectId ?? null }).unwrap(), 'Folder created'); }}>+ Folder</Button>
          {current && <Button variant="secondary" onClick={() => { const n = prompt('Rename folder', current.name); if (n && n !== current.name) runWithToast(() => renameFolder({ id: current.id, name: n }).unwrap(), 'Renamed'); }}>Rename</Button>}
          {current && <Button variant="danger" onClick={() => { if (confirm(`Delete folder “${current.name}”? (must be empty)`)) runWithToast(() => delFolder(current.id).unwrap(), 'Folder deleted', () => setSel('all')); }}>Delete</Button>}
        </div>
      </aside>

      <section className="space-y-3 min-w-0" onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-56"><Input placeholder="Search title, number, file, tag…" value={filter.search} onChange={(e) => reset({ search: e.target.value })} /></div>
          <Select value={filter.category} onChange={(e) => reset({ category: e.target.value })}><option value="">All categories</option>{meta?.data.categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select>
          <Select value={filter.status} onChange={(e) => reset({ status: e.target.value })}><option value="">Any status</option>{['draft', 'in_review', 'approved', 'rejected', 'superseded', 'archived'].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</Select>
          <label className="text-xs flex items-center gap-1"><input type="checkbox" checked={filter.expiring} onChange={(e) => reset({ expiring: e.target.checked })} />Expiring ≤ 60 d</label>
          <div className="ml-auto flex gap-2">
            <div className="inline-flex rounded-lg border border-[--line] overflow-hidden text-xs">{(['list', 'grid'] as const).map((v) => <button key={v} onClick={() => setView(v)} className={`px-3 py-2 ${view === v ? 'bg-[--navy] text-white' : 'bg-white text-[--steel]'}`}>{v}</button>)}</div>
            <Button onClick={() => setUpload([])}>+ Upload</Button>
          </div>
        </div>

        {picked.length > 0 && (
          <div className="flex items-center gap-3 bg-[#f3f6fa] border border-[--navy]/30 rounded-lg px-3 py-2 text-sm">
            <b>{picked.length} selected</b>
            <button className="text-[--navy] font-medium" onClick={() => setMoveOpen(true)}>Move…</button>
            <button className="text-[--navy] font-medium" onClick={() => runWithToast(() => bulk({ ids: picked, action: 'status', status: 'archived' }).unwrap(), 'Archived', () => setPicked([]))}>Archive</button>
            <button className="text-[--rust] font-medium" onClick={() => { if (confirm(`Delete ${picked.length} document(s)?`)) runWithToast(() => bulk({ ids: picked, action: 'delete' }).unwrap(), 'Deleted', () => setPicked([])); }}>Delete</button>
            <button className="ml-auto text-xs text-[--steel]" onClick={() => setPicked([])}>Clear</button>
          </div>
        )}

        <div className={`rounded-xl transition-colors ${over ? 'ring-2 ring-[--navy] bg-[#f3f6fa]' : ''}`}>
          {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load documents." /> : !data?.data.length ? <EmptyState title="No documents here" hint="Drop files onto this area or click Upload." /> : view === 'list' ? (
            <div className="border border-[--line] rounded-xl overflow-x-auto bg-white">
              <table className="w-full text-[13px]">
                <thead className="bg-[--paper] text-[--steel] text-[11px] uppercase font-mono"><tr><th className="p-2.5 w-8" /><th className="text-left p-2.5">Name</th><th className="text-left p-2.5">Category</th><th className="text-left p-2.5">Ver.</th><th className="text-left p-2.5">Size</th><th className="text-left p-2.5">Status</th><th className="text-left p-2.5">By</th><th className="text-left p-2.5">Updated</th></tr></thead>
                <tbody className="divide-y divide-[--line]">{data.data.map((d: DocRow) => (
                  <tr key={d.id} className="hover:bg-[--paper]">
                    <td className="p-2.5"><input type="checkbox" checked={picked.includes(d.id)} onChange={() => toggle(d.id)} /></td>
                    <td className="p-2.5"><button className="text-left font-medium text-[--navy] hover:underline" onClick={() => setOpenId(d.id)}>{fileIcon(d.mime_type, d.file_name)} {d.title}</button>
                      <div className="text-xs text-[--steel]">{[d.doc_number, d.project, ...d.tags.slice(0, 3).map((t) => `#${t}`)].filter(Boolean).join(' · ')}{d.is_confidential ? ' · 🔒' : ''}</div></td>
                    <td className="p-2.5">{d.category_label}</td><td className="p-2.5 whitespace-nowrap">v{d.version}{d.revision ? ` · ${d.revision}` : ''}</td><td className="p-2.5">{fileSize(d.file_size)}</td>
                    <td className="p-2.5"><Badge tone={statusTone[d.status]}>{humanize(d.status)}</Badge>{d.expires_in_days !== null && d.expires_in_days <= 30 && <Badge tone={d.expires_in_days < 0 ? 'rust' : 'amber'}>{d.expires_in_days < 0 ? 'expired' : `${d.expires_in_days} d`}</Badge>}</td>
                    <td className="p-2.5">{d.uploader ?? '—'}</td><td className="p-2.5 whitespace-nowrap">{d.updated_at.slice(0, 10)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">{data.data.map((d) => (
              <button key={d.id} onClick={() => setOpenId(d.id)} className="text-left bg-white border border-[--line] rounded-xl p-4 hover:shadow-md transition-shadow">
                <div className="text-4xl">{fileIcon(d.mime_type, d.file_name)}</div>
                <div className="font-medium text-[13px] mt-2 line-clamp-2">{d.title}</div>
                <div className="text-xs text-[--steel] mt-0.5">{d.doc_number ?? d.category_label} · v{d.version}</div>
                <div className="mt-2"><Badge tone={statusTone[d.status]}>{humanize(d.status)}</Badge></div>
              </button>
            ))}</div>
          )}
        </div>
        {data && data.meta.last_page > 1 && <div className="flex justify-between text-xs text-[--steel]"><span>Page {data.meta.current_page} of {data.meta.last_page} · {data.meta.total} documents</span><div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="secondary" disabled={page >= data.meta.last_page} onClick={() => setPage(page + 1)}>Next</Button></div></div>}
      </section>

      {upload && <UploadModal projectId={projectId} folderId={typeof sel === 'number' ? sel : undefined} initialFiles={upload} onClose={() => setUpload(null)} />}
      <DocumentDrawer id={openId} onClose={() => setOpenId(null)} />
      {moveOpen && (
        <MoveModal folders={folders} onClose={() => setMoveOpen(false)} onMove={(fid) => runWithToast(() => bulk({ ids: picked, action: 'move', folder_id: fid }).unwrap(), 'Moved', () => { setMoveOpen(false); setPicked([]); })} />
      )}
    </div>
  );
}

function TreeRow({ label, active, onClick, count, icon, depth = 0 }: { label: string; active: boolean; onClick: () => void; count?: number; icon?: string; depth?: number }) {
  return <button onClick={onClick} style={{ paddingLeft: 8 + depth * 14 }} className={`w-full flex items-center gap-2 py-1.5 pr-2 rounded-md text-left ${active ? 'bg-[--navy] text-white' : 'hover:bg-[--paper]'}`}><span>{icon ?? '📁'}</span><span className="flex-1 truncate">{label}</span>{count !== undefined && count > 0 && <span className={`text-[11px] font-mono ${active ? 'text-white/80' : 'text-[--steel]'}`}>{count}</span>}</button>;
}
function Tree({ folders, parent, depth, sel, onSel }: { folders: Folder[]; parent: number | null; depth: number; sel: Sel; onSel: (id: number) => void }) {
  const kids = useMemo(() => folders.filter((f) => f.parent_id === parent), [folders, parent]);
  return <>{kids.map((f) => <div key={f.id}><TreeRow label={f.name} count={f.doc_count} active={sel === f.id} onClick={() => onSel(f.id)} depth={depth} />{depth < 6 && <Tree folders={folders} parent={f.id} depth={depth + 1} sel={sel} onSel={onSel} />}</div>)}</>;
}
function MoveModal({ folders, onMove, onClose }: { folders: Folder[]; onMove: (id: number | null) => void; onClose: () => void }) {
  const [fid, setFid] = useState('');
  return (
    <Modal open onClose={onClose} title="Move to folder"><div className="space-y-3">
      <Select value={fid} onChange={(e) => setFid(e.target.value)}><option value="">Unfiled</option>{folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>
      <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => onMove(fid ? Number(fid) : null)}>Move</Button></div></div></Modal>
  );
}
