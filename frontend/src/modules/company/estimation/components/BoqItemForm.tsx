import { useState, type FormEvent } from 'react';
import { useCreateBoqItemMutation, useUpdateBoqItemMutation } from '../api/estimationApi';
import { useGetBoqItemMastersQuery } from '../../boq-item-master/boqItemMasterApi';
import type { BoqItem, BoqItemType } from '../types/estimation.types';

interface Props {
  boqId: number;
  item?: BoqItem;
  onSaved: () => void;
  onCancel: () => void;
}

const input = 'w-full rounded-lg border border-[--line] px-3 py-2 text-sm bg-white';

const TYPES: { value: BoqItemType; label: string }[] = [
  { value: 'material', label: 'Material' },
  { value: 'labour', label: 'Labour' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'subcontract', label: 'Subcontract' },
  { value: 'other', label: 'Other' },
];

/** One BOQ line. Pick a catalogue item to pre-fill its code, description, unit and rate. */
export function BoqItemForm({ boqId, item, onSaved, onCancel }: Props) {
  const [masterId, setMasterId] = useState(String(item?.boq_item_master_id ?? ''));
  const [itemType, setItemType] = useState<BoqItemType>(item?.item_type ?? 'material');
  const [code, setCode] = useState(item?.code ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [quantity, setQuantity] = useState(String(item?.quantity ?? ''));
  const [unit, setUnit] = useState(item?.unit ?? '');
  const [rate, setRate] = useState(item?.rate != null ? String(item.rate) : '');
  const [notes, setNotes] = useState(item?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const { data: masters } = useGetBoqItemMastersQuery({ search: search || undefined, status: 'active' });
  const [createItem, { isLoading: creating }] = useCreateBoqItemMutation();
  const [updateItem, { isLoading: updating }] = useUpdateBoqItemMutation();

  function pickMaster(value: string) {
    setMasterId(value);
    const m = masters?.data.find((x) => x.id === Number(value));
    if (!m) return;
    setCode(m.code);
    setDescription(m.name);
    setUnit(m.unit);
    if (m.default_rate != null) setRate(String(m.default_rate));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!(Number(rate) > 0)) return setError('Rate must be greater than zero.');
    if (!(Number(quantity) > 0)) return setError('Quantity must be greater than zero.');

    const payload = {
      boq_item_master_id: masterId ? Number(masterId) : null,
      item_code: code || undefined,
      category: itemType,
      description,
      quantity: Number(quantity),
      unit,
      rate: Number(rate),
      notes: notes || undefined,
    } as unknown as Partial<BoqItem>;

    try {
      if (item) await updateItem({ id: item.id, data: payload }).unwrap();
      else await createItem({ boqId, data: payload }).unwrap();
      onSaved();
    } catch (err) {
      const d = (err as { data?: { message?: string; errors?: Record<string, string[]> } })?.data;
      setError(d?.errors ? Object.values(d.errors).flat()[0] : d?.message ?? 'Could not save this line.');
    }
  }

  const amount = Number(quantity) * Number(rate);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-lg border border-[--line] p-3 space-y-2 bg-[--paper]">
        <label htmlFor="boq-master-search" className="text-sm font-medium">From BOQ item master (optional)</label>
        <input id="boq-master-search" className={input} placeholder="Search by code or name" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="BOQ item master" className={input} value={masterId} onChange={(e) => pickMaster(e.target.value)}>
          <option value="">— Type the line manually —</option>
          {masters?.data.map((m) => (
            <option key={m.id} value={m.id}>{m.code} · {m.name} ({m.unit}{m.default_rate != null ? ` · ₹${m.default_rate}` : ''})</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm">
          Type
          <select className={input} value={itemType} onChange={(e) => setItemType(e.target.value as BoqItemType)}>
            {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
        <label className="text-sm">
          Item code
          <input className={input} value={code} maxLength={30} onChange={(e) => setCode(e.target.value)} />
        </label>
      </div>

      <label className="text-sm block">
        Description
        <input required className={input} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>

      <div className="grid grid-cols-3 gap-3">
        <label className="text-sm">
          Quantity
          <input required min="0.001" step="any" type="number" className={input} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </label>
        <label className="text-sm">
          Unit
          <input required className={input} value={unit} onChange={(e) => setUnit(e.target.value)} />
        </label>
        <label className="text-sm">
          Rate (₹)
          <input required min="0.01" step="any" type="number" className={input} value={rate} onChange={(e) => setRate(e.target.value)} />
        </label>
      </div>

      <div className="text-sm text-[--steel]">Amount: <b className="text-[--ink]">₹{(Number.isFinite(amount) ? amount : 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</b></div>

      <label className="text-sm block">
        Notes
        <textarea className={input} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>

      {error && <p className="text-sm text-[--rust]">{error}</p>}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-lg border px-4 py-2">Cancel</button>
        <button type="submit" disabled={creating || updating} className="rounded-lg bg-[--navy] px-4 py-2 text-white">
          {creating || updating ? 'Saving…' : item ? 'Update Line' : 'Add Line'}
        </button>
      </div>
    </form>
  );
}
