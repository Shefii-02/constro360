import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { useCreateBinMutation, useGetWarehouseQuery, useGetWarehousesQuery, useSaveWarehouseMutation } from '../api/warehouseApi';
import type { Warehouse, WarehouseType } from '../types/warehouse.types';
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, Field, Input, LoadingState, Select, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { humanize } from '../../shared/utils/format';
import { rtkErrorMessage } from '../../shared/utils/rtkError';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { useWarehousePermissions } from '../hooks/useWarehousePermissions';
import { WarehouseSelect } from './pickers';

const TYPES: WarehouseType[] = ['central', 'regional', 'site', 'transit'];
const TYPE_TONE = { central: 'navy', regional: 'amber', site: 'green', transit: 'neutral' } as const;

function WarehouseForm({ initial, onClose }: { initial: Partial<Warehouse>; onClose: () => void }) {
  const [save, { isLoading }] = useSaveWarehouseMutation();
  const [form, setForm] = useState<Partial<Warehouse>>({ type: 'central', is_active: true, ...initial });
  const set = <K extends keyof Warehouse>(k: K, v: Warehouse[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const { id, code, name, type, parent_id, project_id, address, area_sqft, is_active } = form;
      await save({ id, code, name, type, parent_id: parent_id ?? null, project_id: project_id ?? null, address, area_sqft, is_active }).unwrap();
      toast.success('Warehouse saved');
      onClose();
    } catch (err) {
      toast.error(rtkErrorMessage(err));
    }
  };

  return (
    <Modal open onClose={onClose} title={form.id ? `Edit ${form.code}` : 'New warehouse'} width="max-w-lg">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Code"><Input required value={form.code ?? ''} onChange={(e) => set('code', e.target.value.toUpperCase())} /></Field>
          <Field label="Type">
            <Select value={form.type} onChange={(e) => set('type', e.target.value as WarehouseType)}>
              {TYPES.map((t) => <option key={t} value={t}>{humanize(t)}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Name"><Input required value={form.name ?? ''} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="Parent warehouse" hint="e.g. a site store under its regional warehouse">
          <WarehouseSelect placeholder="None (top level)" value={form.parent_id ?? undefined} exclude={form.id} onChange={(id) => set('parent_id', id ?? null)} />
        </Field>
        {form.type === 'site' && (
          <Field label="Project"><ProjectSelect required value={form.project_id ?? undefined} onChange={(id) => set('project_id', id ?? null)} /></Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Area (sq ft)"><Input type="number" min={0} value={form.area_sqft ?? ''} onChange={(e) => set('area_sqft', e.target.value ? Number(e.target.value) : null)} /></Field>
          <label className="flex items-center gap-2 text-sm mt-6">
            <input type="checkbox" checked={!!form.is_active} onChange={(e) => set('is_active', e.target.checked)} /> Active
          </label>
        </div>
        <Field label="Address"><Input value={form.address ?? ''} onChange={(e) => set('address', e.target.value)} /></Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isLoading}>Save</Button>
        </div>
      </form>
    </Modal>
  );
}

function BinsCard({ warehouseId }: { warehouseId: number }) {
  const { canManageStructure } = useWarehousePermissions();
  const { data } = useGetWarehouseQuery(warehouseId);
  const [createBin, { isLoading }] = useCreateBinMutation();
  const [bin, setBin] = useState({ code: '', zone: '', rack: '', capacity: '' });
  const w = data?.data;

  const add = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createBin({ warehouse_id: warehouseId, code: bin.code, zone: bin.zone || undefined, rack: bin.rack || undefined, capacity: bin.capacity ? Number(bin.capacity) : null }).unwrap();
      setBin({ code: '', zone: '', rack: '', capacity: '' });
    } catch (err) {
      toast.error(rtkErrorMessage(err));
    }
  };

  return (
    <Card>
      <CardHeader title={`Bins · ${w?.name ?? ''}`} meta="Storage locations used for put-away and capacity tracking" />
      {!w?.bins?.length ? <p className="text-sm text-[--steel] mb-4">No bins yet — stock is held on the floor.</p> : (
        <div className="flex flex-wrap gap-2 mb-4">
          {w.bins.map((b) => (
            <span key={b.id} className="border border-[--line] rounded-lg px-3 py-1.5 text-xs">
              <span className="font-mono font-semibold">{b.code}</span>
              {(b.zone || b.rack) && <span className="text-[--steel]"> · {[b.zone && `Zone ${b.zone}`, b.rack && `Rack ${b.rack}`].filter(Boolean).join(', ')}</span>}
              {b.capacity !== null && <span className="text-[--steel]"> · cap {b.capacity}</span>}
            </span>
          ))}
        </div>
      )}
      {canManageStructure && (
        <form onSubmit={add} className="grid grid-cols-5 gap-2">
          <Input required placeholder="Bin code" value={bin.code} onChange={(e) => setBin({ ...bin, code: e.target.value.toUpperCase() })} />
          <Input placeholder="Zone" value={bin.zone} onChange={(e) => setBin({ ...bin, zone: e.target.value })} />
          <Input placeholder="Rack" value={bin.rack} onChange={(e) => setBin({ ...bin, rack: e.target.value })} />
          <Input type="number" min={0} placeholder="Capacity" value={bin.capacity} onChange={(e) => setBin({ ...bin, capacity: e.target.value })} />
          <Button type="submit" disabled={isLoading}>Add bin</Button>
        </form>
      )}
    </Card>
  );
}

export function StructurePanel() {
  const { canManageStructure } = useWarehousePermissions();
  const { data, isLoading, isError } = useGetWarehousesQuery();
  const [editing, setEditing] = useState<Partial<Warehouse> | null>(null);
  const [binsFor, setBinsFor] = useState<number | null>(null);

  // Order as a tree: each warehouse followed by its children, indented by depth.
  const rows = data?.data ?? [];
  const tree: { w: Warehouse; depth: number }[] = [];
  const walk = (parentId: number | null, depth: number) =>
    rows.filter((w) => (w.parent_id ?? null) === parentId).forEach((w) => { tree.push({ w, depth }); walk(w.id, depth + 1); });
  walk(null, 0);
  rows.filter((w) => !tree.some((t) => t.w.id === w.id)).forEach((w) => tree.push({ w, depth: 0 }));

  return (
    <div className="space-y-4">
      {canManageStructure && <div className="flex justify-end"><Button onClick={() => setEditing({})}>+ New warehouse</Button></div>}
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load warehouses." /> : !tree.length ? (
        <EmptyState title="No warehouses" hint="Start with a central warehouse, then add regional, site and transit stores under it." />
      ) : (
        <Table>
          <Thead><tr><Th>Warehouse</Th><Th>Type</Th><Th>Project</Th><Th>Bins</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>
            {tree.map(({ w, depth }) => (
              <Tr key={w.id} onClick={() => setBinsFor(w.id)} className={binsFor === w.id ? 'bg-[--paper]' : ''}>
                <Td>
                  <span style={{ paddingLeft: depth * 20 }} className="inline-flex items-center gap-2">
                    {depth > 0 && <span className="text-[--steel]">└</span>}
                    <span className="font-mono text-xs text-[--steel]">{w.code}</span>{w.name}
                  </span>
                </Td>
                <Td><Badge tone={TYPE_TONE[w.type]}>{w.type}</Badge></Td>
                <Td>{w.project?.name ?? '—'}</Td>
                <Td>{w.bins_count ?? 0}</Td>
                <Td>{w.is_active ? <Badge tone="green">active</Badge> : <Badge>inactive</Badge>}</Td>
                <Td className="text-right">
                  {canManageStructure && (
                    <Button variant="ghost" onClick={() => setEditing(w)}>Edit</Button>
                  )}
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}
      {binsFor && <BinsCard warehouseId={binsFor} />}
      {editing && <WarehouseForm key={editing.id ?? 'new'} initial={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
