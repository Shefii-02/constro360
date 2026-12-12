import React, { useEffect, useState } from 'react';
import {
  useCreateMaterialCategoryMutation,
  useUpdateMaterialCategoryMutation,
  type MaterialCategory,
} from '../api/materialCategoryApi';

interface CategoryFormModalProps {
  open: boolean;
  category?: MaterialCategory | null;
  onSaved: () => void;
  onClose: () => void;
}

interface FormState {
  code: string;
  name: string;
  description: string;
  is_subcontracted: boolean;
  is_active: boolean;
  sort_order: number | '';
}

const emptyForm: FormState = {
  code: '',
  name: '',
  description: '',
  is_subcontracted: false,
  is_active: true,
  sort_order: '',
};

export default function CategoryFormModal({
  open,
  category,
  onSaved,
  onClose,
}: CategoryFormModalProps) {
  const isEdit = !!category;
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState('');

  const [createCategory, { isLoading: isCreating, error: createError }] =
    useCreateMaterialCategoryMutation();
  const [updateCategory, { isLoading: isUpdating, error: updateError }] =
    useUpdateMaterialCategoryMutation();

  useEffect(() => {
    if (open) {
      setForm(
        category
          ? {
            code: category.code,
            name: category.name,
            description: category.description ?? '',
            is_subcontracted: category.is_subcontracted,
            is_active: category.is_active,
            sort_order: category.sort_order,
          }
          : emptyForm
      );
      setError('');
    }
  }, [open, category]);

  if (!open) return null;

  const isSaving = isCreating || isUpdating;
  const submitError = createError || updateError;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Name is required.');
      return;
    }
    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      is_subcontracted: form.is_subcontracted,
      is_active: form.is_active,
      ...(form.sort_order !== '' ? { sort_order: Number(form.sort_order) } : {}),
    };
    try {
      if (isEdit && category) {
        await updateCategory({ id: category.id, payload }).unwrap();
      } else {
        await createCategory(payload).unwrap();
      }
      onSaved();
    } catch {
      // submitError below renders the failure
    }
  };

  return (

    <div className="p-2">

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="grid grid-cols-2 gap-4">

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Code</span>
            <input
              type="text"
              autoFocus
              value={form.code}
              onChange={(e) => set('code', e.target.value)}
              className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${error ? 'border-red-400 focus:border-red-500' : 'border-slate-300 focus:border-slate-500'
                }`}
            />
            {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Name</span>
            <input
              type="text"
              autoFocus
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${error ? 'border-red-400 focus:border-red-500' : 'border-slate-300 focus:border-slate-500'
                }`}
            />
            {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
          </label>

        </div>


        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Description</span>
          <textarea
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            rows={3}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Sort order</span>
          <input
            type="number"
            value={form.sort_order}
            onChange={(e) => set('sort_order', e.target.value === '' ? '' : Number(e.target.value))}
            placeholder="Leave blank to add at end"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.is_subcontracted}
            onChange={(e) => set('is_subcontracted', e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          <span className="text-sm text-slate-700">Subcontracted</span>
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => set('is_active', e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          <span className="text-sm text-slate-700">Active</span>
        </label>

        {submitError && (
          <p className="text-sm text-red-600">Couldn&apos;t save the category.</p>
        )}

        <div className="flex justify-end gap-3 pt-2">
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
            {isSaving ? 'Saving…' : isEdit ? 'Save changes' : 'Add category'}
          </button>
        </div>
      </form>
    </div>

  );
}