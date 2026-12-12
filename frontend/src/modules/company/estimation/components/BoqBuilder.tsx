import { useMemo, useState } from 'react';
import {
  useDeleteBoqItemMutation,
  useListBoqItemsQuery,
} from '../api/estimationApi';
import type { BoqItem } from '../types/estimation.types';
import { BoqItemForm } from './BoqItemForm';

interface Props {
  boqId: number;
}

export function BoqBuilder({ boqId }: Props) {
  const { data, isLoading } = useListBoqItemsQuery(boqId);
  const [deleteItem] = useDeleteBoqItemMutation();

  const [editing, setEditing] = useState<BoqItem | undefined>();
  const [showForm, setShowForm] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const totals = useMemo(() => {
    const items = data?.data ?? [];
    return {
      material: items
        .filter((x) => x.item_type === 'material')
        .reduce((s, x) => s + Number(x.estimated_amount || 0), 0),
      labour: items
        .filter((x) => x.item_type === 'labour')
        .reduce((s, x) => s + Number(x.estimated_amount || 0), 0),
      equipment: items
        .filter((x) => x.item_type === 'equipment')
        .reduce((s, x) => s + Number(x.estimated_amount || 0), 0),
      total: items.reduce((s, x) => s + Number(x.estimated_amount || 0), 0),
    };
  }, [data]);

  if (isLoading) return <div>Loading BOQ...</div>;

  const items = data?.data ?? [];

  function toggle(id: number) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  }

  async function deleteSelected() {
    if (!selectedIds.length) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected BOQ items?`)) return;

    for (const itemId of selectedIds) {
      await deleteItem({ boqId, itemId }).unwrap();
    }
    setSelectedIds([]);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">BOQ Preparation</h2>
          <p className="text-sm text-[--steel]">
            Add material, labour, equipment and work quantities.
          </p>
        </div>

        <div className="flex gap-2">
          {selectedIds.length > 0 && (
            <button onClick={deleteSelected} className="rounded-lg border border-red-300 px-3 py-2 text-red-600">
              Delete Selected ({selectedIds.length})
            </button>
          )}

          <button
            onClick={() => { setEditing(undefined); setShowForm(true); }}
            className="rounded-lg bg-[--navy] px-4 py-2 text-white"
          >
            + Add BOQ Item
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3">
        <Summary label="Material" value={totals.material} />
        <Summary label="Labour" value={totals.labour} />
        <Summary label="Equipment" value={totals.equipment} />
        <Summary label="Total" value={totals.total} />
      </div>

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-[--paper]">
              <th className="p-3">
                <input
                  type="checkbox"
                  checked={items.length > 0 && selectedIds.length === items.length}
                  onChange={() =>
                    setSelectedIds(
                      selectedIds.length === items.length ? [] : items.map((x) => x.id),
                    )
                  }
                />
              </th>
              <th className="p-3 text-left">No.</th>
              <th className="p-3 text-left">Type</th>
              <th className="p-3 text-left">Description</th>
              <th className="p-3 text-right">Qty</th>
              <th className="p-3">Unit</th>
              <th className="p-3 text-right">Rate</th>
              <th className="p-3 text-right">Amount</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b">
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(item.id)}
                    onChange={() => toggle(item.id)}
                  />
                </td>
                <td className="p-3">{item.item_no}</td>
                <td className="p-3 capitalize">{item.item_type}</td>
                <td className="p-3">{item.description}</td>
                <td className="p-3 text-right">{item.quantity}</td>
                <td className="p-3 text-center">{item.unit}</td>
                <td className="p-3 text-right">₹{Number(
                  item.vendor_rate ??
                  item.material_rate ??
                  item.labour_rate ??
                  item.equipment_rate ??
                  0
                ).toLocaleString('en-IN')}</td>
                <td className="p-3 text-right font-medium">
                  ₹{Number(item.estimated_amount).toLocaleString('en-IN')}
                </td>
                <td className="p-3">
                  <button
                    onClick={() => { setEditing(item); setShowForm(true); }}
                    className="text-[--navy] hover:underline"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="rounded-xl border p-5">
          <BoqItemForm
            boqId={boqId}
            item={editing}
            onSaved={() => setShowForm(false)}
            onCancel={() => setShowForm(false)}
          />
        </div>
      )}
    </div>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border p-4">
      <div className="text-xs text-[--steel]">{label}</div>
      <div className="mt-1 text-lg font-semibold">
        ₹{value.toLocaleString('en-IN')}
      </div>
    </div>
  );
}
