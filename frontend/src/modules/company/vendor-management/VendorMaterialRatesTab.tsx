import React, { useMemo, useState } from 'react';
import {
  useGetVendorMaterialRatesQuery,
  useCreateVendorMaterialRatesBulkMutation,
  useDeleteVendorMaterialRateMutation,
  useDeleteVendorMaterialRatesBulkMutation,
  type VendorMaterialRate,
  type NewVendorMaterialRateItem,
} from './vendorMaterialRateApi';
import ConfirmDialog from './ConfirmDialog';

// Adjust this import path to wherever your materials RTK Query slice lives
// (see the earlier "material-management" module — materialMasterApi.ts).
import { useGetMaterialsQuery } from '../material-management/materials/api/materialMasterApi';

import { isoDate } from '../shared/utils/format';
export default function VendorMaterialRatesTab({ vendorId }: { vendorId: number }) {
  const { data, isLoading, isError, refetch } = useGetVendorMaterialRatesQuery({ vendor_id: vendorId });
  const { data: materialPage } = useGetMaterialsQuery({ page: 1 });

  const materialNameById = useMemo(() => {
    const map = new Map<number, string>();
    materialPage?.data.forEach((m) => map.set(m.id, `${m.code} — ${m.name}`));
    return map;
  }, [materialPage]);

  const [isBulkAdding, setIsBulkAdding] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [pendingDelete, setPendingDelete] = useState<VendorMaterialRate | null>(null);
  const [pendingBulkDelete, setPendingBulkDelete] = useState(false);

  const [deleteRate, { isLoading: isDeleting }] = useDeleteVendorMaterialRateMutation();
  const [deleteRatesBulk, { isLoading: isBulkDeleting }] = useDeleteVendorMaterialRatesBulkMutation();

  const toggleSelected = (id: number) =>
    setSelectedIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;
    try {
      await deleteRate(pendingDelete.id).unwrap();
      setPendingDelete(null);
    } catch {
      // surface via app toast system
    }
  };

  const handleBulkDeleteConfirm = async () => {
    try {
      await deleteRatesBulk(selectedIds).unwrap();
      setSelectedIds([]);
      setPendingBulkDelete(false);
    } catch {
      // surface via app toast system
    }
  };

  const statusBadge = (s: VendorMaterialRate['status']) =>
    s === 'active'
      ? 'bg-green-100 text-green-700'
      : s === 'superseded'
      ? 'bg-slate-100 text-slate-500'
      : 'bg-amber-100 text-amber-700';

  return (
    <div>
      <p className="mb-4 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-500">
        Adding a new rate for a material automatically closes out and supersedes that
        material&apos;s current active rate — you never need to set <code>effective_to</code> or
        status by hand.
      </p>

      <div className="mb-4 flex justify-end gap-2">
        {selectedIds.length > 0 && (
          <button
            onClick={() => setPendingBulkDelete(true)}
            className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            Delete {selectedIds.length} selected
          </button>
        )}
        <button
          onClick={() => setIsBulkAdding(true)}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          + Add rate(s)
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="w-8 px-4 py-3" />
              <th className="px-4 py-3 text-left font-medium text-slate-600">Material</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Rate</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Effective from</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Effective to</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Source</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
              <th className="px-4 py-3 text-right font-medium text-slate-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {isLoading && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                  Loading…
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-red-600">
                  Failed to load rates.{' '}
                  <button onClick={() => refetch()} className="underline">
                    Retry
                  </button>
                </td>
              </tr>
            )}
            {!isLoading && !isError && data?.data.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                  No material rates yet.
                </td>
              </tr>
            )}
            {data?.data.map((r) => (
              <tr key={r.id} className={`hover:bg-slate-50 ${r.status === 'superseded' ? 'text-slate-400' : ''}`}>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(r.id)}
                    onChange={() => toggleSelected(r.id)}
                  />
                </td>
                <td className="px-4 py-3 font-medium">
                  {materialNameById.get(r.material_id) ?? `#${r.material_id}`}
                </td>
                <td className="px-4 py-3">{Number(r.rate).toFixed(2)}</td>
                <td className="px-4 py-3">{new Date(r.effective_from).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  {r.effective_to ? new Date(r.effective_to).toLocaleDateString() : '—'}
                </td>
                <td className="px-4 py-3 capitalize">{r.source}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge(r.status)}`}>
                    {r.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-3 text-sm">
                    <button onClick={() => setPendingDelete(r)} className="text-red-600 hover:underline">
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <BulkRateEditor
        open={isBulkAdding}
        vendorId={vendorId}
        materials={materialPage?.data ?? []}
        onClose={() => setIsBulkAdding(false)}
        onSaved={() => setIsBulkAdding(false)}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete rate"
        message={
          <>
            Permanently delete this rate for{' '}
            <span className="font-medium text-slate-900">
              {pendingDelete && (materialNameById.get(pendingDelete.material_id) ?? `#${pendingDelete.material_id}`)}
            </span>
            ? This table has no trash — it cannot be undone.
          </>
        }
        confirmLabel="Delete permanently"
        isBusy={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setPendingDelete(null)}
      />

      <ConfirmDialog
        open={pendingBulkDelete}
        title="Delete selected rates"
        message={
          <>
            Permanently delete <span className="font-medium text-slate-900">{selectedIds.length}</span>{' '}
            rate{selectedIds.length === 1 ? '' : 's'}? This cannot be undone.
          </>
        }
        confirmLabel="Delete permanently"
        isBusy={isBulkDeleting}
        onConfirm={handleBulkDeleteConfirm}
        onCancel={() => setPendingBulkDelete(false)}
      />
    </div>
  );
}

// ------------------------------------------------------------------
// Bulk add editor — multiple material + rate rows submitted together.
// Each row becomes its own vendor_material_rates insert; the backend
// supersede logic runs per (vendor_id, material_id) independently.
// ------------------------------------------------------------------
type DraftRow = NewVendorMaterialRateItem & { key: string };

function makeEmptyRow(): DraftRow {
  return {
    key: crypto.randomUUID ? crypto.randomUUID() : String(Math.random()),
    material_id: 0,
    rate: 0,
    effective_from: isoDate(),
    source: 'quotation',
    notes: '',
  };
}

function BulkRateEditor({
  open,
  vendorId,
  materials,
  onSaved,
  onClose,
}: {
  open: boolean;
  vendorId: number;
  materials: { id: number; code: string; name: string }[];
  onSaved: () => void;
  onClose: () => void;
}) {
  const [rows, setRows] = useState<DraftRow[]>([makeEmptyRow()]);
  const [error, setError] = useState('');

  const [createRatesBulk, { isLoading: isSaving, error: submitError }] =
    useCreateVendorMaterialRatesBulkMutation();

  React.useEffect(() => {
    if (open) {
      setRows([makeEmptyRow()]);
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const updateRow = (key: string, patch: Partial<DraftRow>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const removeRow = (key: string) => setRows((rs) => rs.filter((r) => r.key !== key));

  const addRow = () => setRows((rs) => [...rs, makeEmptyRow()]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const invalid = rows.some((r) => !r.material_id || !r.rate || !r.effective_from || !r.source.trim());
    if (invalid) {
      setError('Every row needs a material, rate, effective-from date, and source.');
      return;
    }
    const materialIds = rows.map((r) => r.material_id);
    if (new Set(materialIds).size !== materialIds.length) {
      setError('Each material can only appear once per batch.');
      return;
    }

    try {
      await createRatesBulk({
        vendor_id: vendorId,
        items: rows.map(({ key, ...item }) => ({
          ...item,
          notes: item.notes?.trim() || undefined,
        })),
      }).unwrap();
      onSaved();
    } catch {
      // submitError below renders the failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-slate-900">Add material rates</h2>
        <p className="mt-1 text-sm text-slate-500">
          Add as many materials as you need — each row supersedes that material&apos;s current
          active rate, if any.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-3">
            {rows.map((row, idx) => (
              <div key={row.key} className="grid grid-cols-12 gap-2 rounded-md border border-slate-200 p-3">
                <select
                  value={row.material_id || ''}
                  onChange={(e) => updateRow(row.key, { material_id: Number(e.target.value) })}
                  className="col-span-4 rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                >
                  <option value="">Material…</option>
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.code} — {m.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  placeholder="Rate"
                  value={row.rate || ''}
                  onChange={(e) => updateRow(row.key, { rate: Number(e.target.value) })}
                  className="col-span-2 rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                />
                <input
                  type="date"
                  value={row.effective_from}
                  onChange={(e) => updateRow(row.key, { effective_from: e.target.value })}
                  className="col-span-2 rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                />
                <select
                  value={row.source}
                  onChange={(e) => updateRow(row.key, { source: e.target.value })}
                  className="col-span-2 rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                >
                  <option value="quotation">Quotation</option>
                  <option value="contract">Contract</option>
                  <option value="market">Market</option>
                  <option value="other">Other</option>
                </select>
                <input
                  type="text"
                  placeholder="Notes (optional)"
                  value={row.notes ?? ''}
                  onChange={(e) => updateRow(row.key, { notes: e.target.value })}
                  className="col-span-1 rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => removeRow(row.key)}
                  disabled={rows.length === 1}
                  className="col-span-1 rounded-md text-red-500 hover:bg-red-50 disabled:opacity-30"
                  aria-label={`Remove row ${idx + 1}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addRow}
            className="rounded-md border border-dashed border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:border-slate-400"
          >
            + Add another material
          </button>

          {error && <p className="text-sm text-red-600">{error}</p>}
          {submitError && <p className="text-sm text-red-600">Couldn&apos;t save these rates. Please try again.</p>}

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {isSaving ? 'Saving…' : `Save ${rows.length} rate${rows.length === 1 ? '' : 's'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
