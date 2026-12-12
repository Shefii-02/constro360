import { useState } from 'react';
import {
  useCreateMaterialMutation,
  useUpdateMaterialMutation,
  type Material,
  type CreateMaterialPayload,
} from '../api/materialMasterApi';
import { useGetMaterialCategoriesQuery } from '../../categories/api/materialCategoryApi';

interface MaterialFormModalProps {
  open: boolean;
  material?: Material | null;
  onClose: () => void;
  onSaved?: () => void;
}

export default function MaterialFormModal({ open, material, onClose, onSaved }: MaterialFormModalProps) {
  const isEditMode = !!material;

  const [formData, setFormData] = useState<CreateMaterialPayload>({
    code: material?.code ?? '',
    name: material?.name ?? '',
    category_id: material?.category_id ?? 0,
    unit: material?.unit ?? '',
    reorder_level: material?.reorder_level ?? 0,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: categoryPage } = useGetMaterialCategoriesQuery({ page: 1 });
  const [createMaterial] = useCreateMaterialMutation();
  const [updateMaterial] = useUpdateMaterialMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setIsSubmitting(true);

    try {
      if (isEditMode && material) {
        await updateMaterial({ id: material.id, payload: formData }).unwrap();
      } else {
        await createMaterial(formData).unwrap();
      }
      onSaved?.();
      onClose();
    } catch (err: any) {
      const errorMessage = err?.data?.message || 'Failed to save material';
      setErrors({ submit: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'category_id' || name === 'reorder_level' ? Number(value) : value,
    }));
  };

  if (!open) return null;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errors.submit && <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{errors.submit}</div>}

      <div>
        <label htmlFor="code" className="block text-sm font-medium text-slate-700">
          Code *
        </label>
        <input
          type="text"
          id="code"
          name="code"
          value={formData.code}
          onChange={handleChange}
          required
          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          placeholder="e.g., MAT001"
        />
        {errors.code && <p className="mt-1 text-xs text-red-600">{errors.code}</p>}
      </div>

      <div>
        <label htmlFor="name" className="block text-sm font-medium text-slate-700">
          Name *
        </label>
        <input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          required
          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          placeholder="e.g., Cement"
        />
        {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
      </div>

      <div>
        <label htmlFor="category_id" className="block text-sm font-medium text-slate-700">
          Category *
        </label>
        <select
          id="category_id"
          name="category_id"
          value={formData.category_id}
          onChange={handleChange}
          required
          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        >
          <option value="">Select a category</option>
          {categoryPage?.data.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {errors.category_id && <p className="mt-1 text-xs text-red-600">{errors.category_id}</p>}
      </div>

      <div>
        <label htmlFor="unit" className="block text-sm font-medium text-slate-700">
          Unit *
        </label>
        <input
          type="text"
          id="unit"
          name="unit"
          value={formData.unit}
          onChange={handleChange}
          required
          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          placeholder="e.g., kg, bags, m³"
        />
        {errors.unit && <p className="mt-1 text-xs text-red-600">{errors.unit}</p>}
      </div>

      <div>
        <label htmlFor="reorder_level" className="block text-sm font-medium text-slate-700">
          Reorder Level
        </label>
        <input
          type="number"
          id="reorder_level"
          name="reorder_level"
          value={formData.reorder_level}
          onChange={handleChange}
          min="0"
          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          placeholder="0"
        />
        {errors.reorder_level && <p className="mt-1 text-xs text-red-600">{errors.reorder_level}</p>}
      </div>

      <div className="flex gap-3 border-t border-slate-200 pt-4">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Saving…' : isEditMode ? 'Update' : 'Create'}
        </button>
      </div>
    </form>
  );
}
