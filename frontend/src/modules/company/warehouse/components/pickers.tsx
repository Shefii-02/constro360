import { useState } from 'react';
import { useGetMaterialsQuery } from '../../material-management/materials/api/materialMasterApi';
import { Button, Input, Select } from '../../shared/components/ui';
import { humanize } from '../../shared/utils/format';
import { useGetWarehouseQuery, useGetWarehousesQuery } from '../api/warehouseApi';
import type { LineItem } from '../types/warehouse.types';

export function WarehouseSelect({
  value,
  onChange,
  placeholder = 'Select warehouse…',
  required = false,
  exclude,
}: {
  value: number | undefined;
  onChange: (id: number | undefined) => void;
  placeholder?: string;
  required?: boolean;
  exclude?: number;
}) {
  const { data } = useGetWarehousesQuery();
  return (
    <Select required={required} value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}>
      <option value="">{placeholder}</option>
      {data?.data
        .filter((w) => w.is_active && w.id !== exclude)
        .map((w) => (
          <option key={w.id} value={w.id}>
            {w.code} — {w.name} ({humanize(w.type)})
          </option>
        ))}
    </Select>
  );
}

export function BinSelect({ warehouseId, value, onChange }: { warehouseId?: number; value?: number | null; onChange: (id: number | null) => void }) {
  const { data } = useGetWarehouseQuery(warehouseId!, { skip: !warehouseId });
  const bins = data?.data.bins?.filter((b) => b.is_active) ?? [];
  return (
    <Select value={value ?? ''} disabled={!bins.length} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}>
      <option value="">{bins.length ? 'No bin' : '—'}</option>
      {bins.map((b) => (
        <option key={b.id} value={b.id}>{b.code}{b.capacity ? ` (cap ${b.capacity})` : ''}</option>
      ))}
    </Select>
  );
}

/** Searchable material picker over the material master (server-side search). */
export function MaterialPicker({ value, label, onChange }: { value?: number; label?: string; onChange: (id: number, label: string, unit: string) => void }) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const { data, isFetching } = useGetMaterialsQuery({ search: search || undefined }, { skip: !open });

  return (
    <div className="relative">
      <Input
        placeholder="Search material…"
        value={open ? search : label ?? (value ? `#${value}` : '')}
        onFocus={() => { setOpen(true); setSearch(''); }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => setSearch(e.target.value)}
      />
      {open && (
        <ul className="absolute z-20 mt-1 w-full max-h-56 overflow-y-auto bg-white border border-[--line] rounded-lg shadow-lg text-sm">
          {isFetching && <li className="px-3 py-2 text-[--steel]">Searching…</li>}
          {!isFetching && !data?.data.length && <li className="px-3 py-2 text-[--steel]">No materials found</li>}
          {data?.data.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                className="w-full text-left px-3 py-2 hover:bg-[--paper]"
                onMouseDown={() => { onChange(m.id, `${m.code} — ${m.name}`, m.unit); setOpen(false); }}
              >
                <span className="font-mono text-xs text-[--steel] mr-2">{m.code}</span>
                {m.name} <span className="text-[--steel]">({m.unit})</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export type EditableLine = LineItem & { key: number; label?: string; unit?: string };

let lineKey = 0;
export const newLine = (): EditableLine => ({ key: ++lineKey, material_id: 0, quantity: 0 });

/** Editable list of material lines, optionally with unit cost and bin columns. */
export function LineItemsEditor({
  lines,
  onChange,
  withCost = false,
  warehouseId,
  withBin = false,
}: {
  lines: EditableLine[];
  onChange: (lines: EditableLine[]) => void;
  withCost?: boolean;
  warehouseId?: number;
  withBin?: boolean;
}) {
  const update = (key: number, patch: Partial<EditableLine>) => onChange(lines.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  return (
    <div className="space-y-2">
      {lines.map((l) => (
        <div key={l.key} className="grid grid-cols-12 gap-2 items-center">
          <div className={withCost || withBin ? 'col-span-5' : 'col-span-8'}>
            <MaterialPicker value={l.material_id || undefined} label={l.label} onChange={(id, label, unit) => update(l.key, { material_id: id, label, unit })} />
          </div>
          <div className="col-span-2">
            <Input type="number" step="0.001" min={0} placeholder={l.unit ? `Qty (${l.unit})` : 'Qty'} value={l.quantity || ''} onChange={(e) => update(l.key, { quantity: Number(e.target.value) })} />
          </div>
          {withCost && (
            <div className="col-span-2">
              <Input type="number" step="0.01" min={0} placeholder="Unit cost" value={l.unit_cost ?? ''} onChange={(e) => update(l.key, { unit_cost: Number(e.target.value) })} />
            </div>
          )}
          {withBin && (
            <div className="col-span-2">
              <BinSelect warehouseId={warehouseId} value={l.bin_id} onChange={(bin_id) => update(l.key, { bin_id })} />
            </div>
          )}
          <div className="col-span-1 text-right">
            <Button type="button" variant="danger" disabled={lines.length === 1} onClick={() => onChange(lines.filter((x) => x.key !== l.key))}>×</Button>
          </div>
        </div>
      ))}
      <Button type="button" variant="ghost" onClick={() => onChange([...lines, newLine()])}>+ Add line</Button>
    </div>
  );
}

export const toPayload = (lines: EditableLine[]): LineItem[] =>
  lines
    .filter((l) => l.material_id && l.quantity > 0)
    .map(({ material_id, quantity, unit_cost, bin_id }) => ({ material_id, quantity, unit_cost, bin_id: bin_id ?? null }));
