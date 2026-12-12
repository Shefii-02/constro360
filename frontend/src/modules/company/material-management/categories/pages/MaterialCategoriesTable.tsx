import { useEffect, useState } from 'react';
import type { DragEvent, MouseEvent } from 'react';
import type { MaterialCategory } from '../api/materialCategoryApi';
import { useReorderMaterialCategoriesMutation } from '../api/materialCategoryApi';
import { Table, Td, Th, Tr, Thead, Tbody } from '../../../shared/components/ui';

interface MaterialCategoriesTableProps {
  categories: MaterialCategory[];
  onRowClick: (cat: MaterialCategory) => void;
  onEdit: (cat: MaterialCategory) => void;
  onDelete: (cat: MaterialCategory) => void;
}

function Badge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
        ok ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'
      }`}
    >
      {label}
    </span>
  );
}

export default function MaterialCategoriesTable({
  categories,
  onRowClick,
  onEdit,
  onDelete,
}: MaterialCategoriesTableProps) {
  const [order, setOrder] = useState<MaterialCategory[]>(categories);
  const [dragId, setDragId] = useState<number | null>(null);
  const [reorder] = useReorderMaterialCategoriesMutation();

  useEffect(() => {
    setOrder([...categories].sort((a, b) => a.sort_order - b.sort_order));
  }, [categories]);

  const handleDrop = (targetId: number) => {
    if (dragId === null || dragId === targetId) return;
    const next = [...order];
    const fromIdx = next.findIndex((c) => c.id === dragId);
    const toIdx = next.findIndex((c) => c.id === targetId);
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setOrder(next);
    reorder(next.map((c, i) => ({ id: c.id, sort_order: i })));
  };

  const stop = (e: MouseEvent) => e.stopPropagation();

  return (
    <Table>
      <Thead>
        <Tr>
          <Th className="w-6" />
          <Th>Code</Th>
          <Th>Name</Th>
          <Th>Description</Th>
          <Th>Subcontracted</Th>
          <Th>Status</Th>
          <Th className="text-right">Actions</Th>
        </Tr>
      </Thead>
      <Tbody>
        {order.length === 0 && (
          <Tr>
            <Td colSpan={6} className="text-center text-slate-400">
              No categories yet. Add one to get started.
            </Td>
          </Tr>
        )}

        {order.map((cat) => (
          <Tr
            key={cat.id}
            draggable
            onDragStart={() => setDragId(cat.id)}
            onDragOver={(e: DragEvent<HTMLTableRowElement>) => e.preventDefault()}
            onDrop={() => handleDrop(cat.id)}
            onDragEnd={() => setDragId(null)}
            onClick={() => onRowClick(cat)}
            className={dragId === cat.id ? 'opacity-50' : ''}
          >
            <Td className="cursor-grab select-none text-[--steel]" onClick={stop}>
              ⠿
            </Td>
             <Td className="font-medium">{cat.code}</Td>
            <Td className="font-medium">{cat.name}</Td>
            <Td className="max-w-xs truncate text-[--steel]">{cat.description || '—'}</Td>
            <Td>
              <Badge ok={cat.is_subcontracted} label={cat.is_subcontracted ? 'Yes' : 'No'} />
            </Td>
            <Td>
              <Badge ok={cat.is_active} label={cat.is_active ? 'Active' : 'Inactive'} />
            </Td>
            <Td className="text-right">
              <span onClick={stop} className="inline-flex gap-3">
                <button onClick={() => onEdit(cat)} className="text-xs text-[--steel] hover:text-[--ink]">
                  Edit
                </button>
                <button onClick={() => onDelete(cat)} className="text-xs text-red-500 hover:text-red-700">
                  Delete
                </button>
              </span>
            </Td>
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
}