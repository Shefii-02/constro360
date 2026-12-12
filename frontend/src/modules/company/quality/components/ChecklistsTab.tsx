import { useState, type FormEvent } from 'react';
import { useDeleteTemplateMutation, useGetTemplateQuery, useGetTemplatesQuery, useSaveTemplateMutation } from '../api/qualityApi';
import type { InspectionType, Template } from '../types/quality.types';
import { Badge, Button, EmptyState, Field, Input, LoadingState, Select, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { humanize } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';

export function ChecklistsTab() {
  const { data, isLoading } = useGetTemplatesQuery();
  const [del] = useDeleteTemplateMutation();
  const [edit, setEdit] = useState<Template | 'new' | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><p className="text-sm text-[--steel] max-w-2xl">Reusable inspection checklists. Mark items <b>mandatory</b> (a failure fails the inspection) or <b>critical</b> (a failure raises a critical NCR).</p><Button onClick={() => setEdit('new')}>+ New template</Button></div>
      {isLoading ? <LoadingState /> : !data?.data.length ? <EmptyState title="No templates" /> : (
        <Table>
          <Thead><tr><Th>Template</Th><Th>Type</Th><Th>Items</Th><Th>Used</Th><Th>Version</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>{data.data.map((t) => (
            <Tr key={t.id}><Td><button className="font-medium text-[--navy] hover:underline text-left" onClick={() => setEdit(t)}>{t.name}</button><span className="block text-xs text-[--steel]">{t.description}</span></Td>
              <Td className="capitalize">{humanize(t.type)}</Td><Td>{t.item_count}</Td><Td>{t.used_count}</Td><Td>v{t.version}</Td><Td>{t.is_active ? <Badge tone="green">active</Badge> : <Badge tone="neutral">off</Badge>}</Td>
              <Td className="space-x-3 text-xs whitespace-nowrap"><button className="text-[--navy] font-medium" onClick={() => setEdit(t)}>Edit</button><button className="text-[--rust] font-medium" onClick={() => { if (confirm('Delete this template? Past inspections keep their results.')) runWithToast(() => del(t.id).unwrap(), 'Template deleted'); }}>Delete</button></Td></Tr>
          ))}</Tbody>
        </Table>
      )}
      {edit !== null && <TemplateModal tpl={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

type Row = { text: string; is_mandatory: boolean; is_critical: boolean };

function TemplateModal({ tpl, onClose }: { tpl?: Template; onClose: () => void }) {
  const full = useGetTemplateQuery(tpl?.id ?? 0, { skip: !tpl });
  if (tpl && full.isLoading) return <Modal open onClose={onClose} title="Template"><LoadingState /></Modal>;
  return <Editor tpl={full.data?.data ?? tpl} rows={full.data?.data.items.map((i) => ({ text: i.text, is_mandatory: !!i.is_mandatory, is_critical: !!i.is_critical }))} onClose={onClose} />;
}

function Editor({ tpl, rows, onClose }: { tpl?: Template; rows?: Row[]; onClose: () => void }) {
  const [save, st] = useSaveTemplateMutation();
  const [f, setF] = useState({ name: tpl?.name ?? '', type: (tpl?.type ?? 'work') as InspectionType, category: tpl?.category ?? '', description: tpl?.description ?? '', is_active: tpl ? !!tpl.is_active : true });
  const [items, setItems] = useState<Row[]>(rows?.length ? rows : [{ text: '', is_mandatory: false, is_critical: false }]);
  const setI = (i: number, p: Partial<Row>) => setItems((l) => l.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const move = (i: number, d: -1 | 1) => setItems((l) => { const j = i + d; if (j < 0 || j >= l.length) return l; const c = [...l]; [c[i], c[j]] = [c[j], c[i]]; return c; });
  const submit = (e: FormEvent) => { e.preventDefault(); const clean = items.filter((i) => i.text.trim()); if (!clean.length) return; runWithToast(() => save({ id: tpl?.id, data: { ...f, category: f.category || undefined, description: f.description || undefined, items: clean } }).unwrap(), 'Template saved', onClose); };

  return (
    <Modal open onClose={onClose} title={tpl ? `Edit template — v${tpl.version}` : 'New checklist template'} width="max-w-3xl">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2"><Field label="Name"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field></div>
          <Field label="Type"><Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as InspectionType })}><option value="work">Work inspection</option><option value="material">Material inspection</option><option value="site_audit">Site quality audit</option></Select></Field>
          <div className="sm:col-span-2"><Field label="Description"><Textarea rows={1} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field></div>
          <label className="flex items-center gap-2 text-sm mt-6"><input type="checkbox" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} />Active</label>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between items-center"><h4 className="text-[12px] font-mono uppercase tracking-wide text-[--steel]">Checklist items</h4><Button type="button" variant="secondary" onClick={() => setItems([...items, { text: '', is_mandatory: false, is_critical: false }])}>+ Add item</Button></div>
          {items.map((it, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-xs text-[--steel] w-5">{i + 1}</span>
              <Input className="flex-1" value={it.text} onChange={(e) => setI(i, { text: e.target.value })} placeholder="What must be checked?" />
              <label className="text-xs flex items-center gap-1 whitespace-nowrap"><input type="checkbox" checked={it.is_mandatory || it.is_critical} disabled={it.is_critical} onChange={(e) => setI(i, { is_mandatory: e.target.checked })} />Mandatory</label>
              <label className="text-xs flex items-center gap-1 whitespace-nowrap text-[--rust]"><input type="checkbox" checked={it.is_critical} onChange={(e) => setI(i, { is_critical: e.target.checked, is_mandatory: e.target.checked || it.is_mandatory })} />Critical</label>
              <button type="button" className="px-1 text-[--steel] disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button type="button" className="px-1 text-[--steel] disabled:opacity-30" disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button type="button" className="px-1 text-[--rust] disabled:opacity-30" disabled={items.length === 1} onClick={() => setItems(items.filter((_, k) => k !== i))}>✕</button>
            </div>
          ))}
        </div>
        <p className="text-xs text-[--steel]">Editing creates a new version. Inspections already scheduled keep the items they were created with.</p>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading}>Save template</Button></div>
      </form>
    </Modal>
  );
}
