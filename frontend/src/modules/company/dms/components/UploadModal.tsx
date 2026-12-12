import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { useGetDmsMetaQuery, useUploadDocumentsMutation } from '../api/dmsApi';
import { Button, Field, Input, Select, Textarea } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { runWithToast } from '../../finance/components/shared';
import { fileIcon, fileSize } from '../lib/fileActions';

export function UploadModal({ projectId, folderId, initialFiles, defaultCategory, onClose }: { projectId?: number; folderId?: number | null; initialFiles?: File[]; defaultCategory?: string; onClose: () => void }) {
  const { data: meta } = useGetDmsMetaQuery();
  const [upload, st] = useUploadDocumentsMutation();
  const [files, setFiles] = useState<File[]>(initialFiles ?? []);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({ category: defaultCategory ?? 'other', project_id: projectId ? String(projectId) : '', title: '', doc_number: '', revision: '', discipline: '', description: '', tags: '', expires_on: '', is_confidential: false });
  const single = files.length === 1;
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const add = (list: FileList | File[]) => setFiles((cur) => [...cur, ...Array.from(list)].slice(0, 20));
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    files.forEach((file) => fd.append('files[]', file));
    fd.append('category', f.category);
    if (f.project_id) fd.append('project_id', f.project_id);
    if (folderId) fd.append('folder_id', String(folderId));
    if (single && f.title) fd.append('title', f.title);
    if (single && f.doc_number) fd.append('doc_number', f.doc_number);
    if (f.revision) fd.append('revision', f.revision);
    if (f.discipline) fd.append('discipline', f.discipline);
    if (f.description) fd.append('description', f.description);
    if (f.tags) fd.append('tags', f.tags);
    if (f.expires_on) fd.append('expires_on', f.expires_on);
    if (f.is_confidential) fd.append('is_confidential', '1');
    runWithToast(() => upload(fd).unwrap(), `${files.length} file(s) uploaded`, onClose);
  };

  return (
    <Modal open onClose={onClose} title="Upload documents" width="max-w-2xl">
      <form onSubmit={submit} className="space-y-4">
        <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop} onClick={() => input.current?.click()}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${over ? 'border-[--navy] bg-[#f3f6fa]' : 'border-[--line] hover:border-[--steel-light]'}`}>
          <p className="text-sm font-medium">Drop files here or click to browse</p>
          <p className="text-xs text-[--steel] mt-1">Up to 20 files · 50 MB each · PDF, drawings (DWG/DXF), Office files, images, ZIP…</p>
          <input ref={input} type="file" multiple hidden onChange={(e) => e.target.files && add(e.target.files)} />
        </div>
        {files.length > 0 && (
          <ul className="divide-y divide-[--line] border border-[--line] rounded-lg max-h-40 overflow-auto">
            {files.map((file, i) => <li key={i} className="px-3 py-1.5 flex items-center gap-2 text-[13px]"><span>{fileIcon(file.type, file.name)}</span><span className="flex-1 truncate">{file.name}</span><span className="text-xs text-[--steel]">{fileSize(file.size)}</span><button type="button" className="text-[--rust]" onClick={() => setFiles(files.filter((_, k) => k !== i))}>✕</button></li>)}
          </ul>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Category"><Select value={f.category} onChange={set('category')}>{meta?.data.categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select></Field>
          {!projectId && <Field label="Project (optional)"><ProjectSelect allowAll value={f.project_id ? Number(f.project_id) : undefined} onChange={(v) => setF({ ...f, project_id: v ? String(v) : '' })} /></Field>}
          {single && <Field label="Title"><Input value={f.title} onChange={set('title')} placeholder="Defaults to the file name" /></Field>}
          {single && <Field label={f.category === 'drawing' ? 'Drawing number' : 'Document number'}><Input value={f.doc_number} onChange={set('doc_number')} placeholder="ARC-101" /></Field>}
          <Field label="Revision"><Input value={f.revision} onChange={set('revision')} placeholder={f.category === 'drawing' ? 'A' : ''} /></Field>
          {f.category === 'drawing' && <Field label="Discipline"><Select value={f.discipline} onChange={set('discipline')}><option value="">—</option>{meta?.data.disciplines.map((d) => <option key={d} value={d} className="capitalize">{d}</option>)}</Select></Field>}
          <Field label="Expiry date" hint="Licences, insurance, certificates"><Input type="date" value={f.expires_on} onChange={set('expires_on')} /></Field>
          <Field label="Tags" hint="Comma separated"><Input value={f.tags} onChange={set('tags')} placeholder="structural, level-3" /></Field>
        </div>
        <Field label="Description"><Textarea rows={2} value={f.description} onChange={set('description')} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_confidential} onChange={(e) => setF({ ...f, is_confidential: e.target.checked })} />Confidential — visible only to me, admins and people I ask to review</label>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!files.length || st.isLoading}>{st.isLoading ? 'Uploading…' : `Upload ${files.length || ''}`}</Button></div>
      </form>
    </Modal>
  );
}
