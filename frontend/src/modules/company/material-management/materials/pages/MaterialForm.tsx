import React, { useEffect, useState } from 'react';
import {
  useGetMaterialQuery,
  useCreateMaterialMutation,
  useUpdateMaterialMutation,
  type CreateMaterialPayload,
} from '../api/materialMasterApi';
import { useGetMaterialCategoriesQuery } from '../../categories';

interface MaterialFormProps {
  /** Pass to edit an existing material; omit to create a new one. */
  materialId?: number;
  /** Locks the category select to this id (used when adding from inside a category drawer). */
  presetCategoryId?: number;
  onSaved: () => void;
  onCancel: () => void;
}

type FormState = {
  code: string;
  name: string;
  category_id: number | '';
  unit: string;
  reorder_level: string;
};

const emptyForm: FormState = { code: '', name: '', category_id: '', unit: '', reorder_level: '0' };

type FieldErrors = Partial<Record<keyof FormState, string>>;

function validate(form: FormState): FieldErrors {
  const errors: FieldErrors = {};
  if (!form.name.trim()) errors.name = 'Name is required.';
  if (!form.category_id) errors.category_id = 'Category is required.';
  if (!form.unit.trim()) errors.unit = 'Unit is required.';
  if (form.reorder_level !== '' && Number.isNaN(Number(form.reorder_level))) {
    errors.reorder_level = 'Must be a number.';
  }
  return errors;
}

export default function MaterialForm({
  materialId,
  presetCategoryId,
  onSaved,
  onCancel,
}: MaterialFormProps) {
  const isEdit = !!materialId;

  

  const { data: existing, isLoading: isLoadingExisting } = useGetMaterialQuery(
    materialId as number,
    { skip: !isEdit }
  );


  const { data: categoryPage } = useGetMaterialCategoriesQuery({ page: 1 });

  const [createMaterial, { isLoading: isCreating, error: createError }] = useCreateMaterialMutation();
  const [updateMaterial, { isLoading: isUpdating, error: updateError }] = useUpdateMaterialMutation();

  const [form, setForm] = useState<FormState>({
    ...emptyForm,
    category_id: presetCategoryId ?? '',
  });
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (existing) {
      setForm({
        code: existing.code,
        name: existing.name,
        category_id: existing.category_id,
        unit: existing.unit,
        reorder_level: String(existing.reorder_level ?? 0),
      });
    } else if (!isEdit) {
      // Reset to a clean form when switching from edit -> add without unmounting
      // (e.g. Drawer stays mounted and only materialId changes to undefined).
      setForm({ ...emptyForm, category_id: presetCategoryId ?? '' });
    }
    setErrors({});
  }, [existing, isEdit, presetCategoryId]);

  const isSaving = isCreating || isUpdating;
  const submitError = createError || updateError;

  const setField = (field: keyof FormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => setForm((f) => ({ ...f, [field]: e.target.value as any }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fieldErrors = validate(form);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    const payload: CreateMaterialPayload = {
      name: form.name.trim(),
      category_id: Number(form.category_id),
      unit: form.unit.trim(),
      reorder_level: form.reorder_level === '' ? 0 : Number(form.reorder_level),
    };

    try {
      if (isEdit) {
        await updateMaterial({ id: materialId as number, payload }).unwrap();
      } else {
        await createMaterial(payload).unwrap();
      }
      onSaved();
    } catch {
      // submitError below renders the failure
    }
  };

  if (isEdit && isLoadingExisting) {
    return <div className="py-8 text-center text-slate-500">Loading material…</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Category" error={errors.category_id}>
          <select
            value={form.category_id}
            onChange={setField('category_id')}
            disabled={!!presetCategoryId}
            className={`${inputClass(!!errors.category_id)} disabled:bg-slate-100 disabled:text-slate-500`}
          >
            <option value="">Select category…</option>
            {categoryPage?.data.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>

        {/* <Field label="Code" error={errors.code}>
          <input
            type="text"
            value={form.code}
            onChange={setField('code')}
            className={inputClass(!!errors.code)}
          />
        </Field> */}
        <Field label="Name" error={errors.name}>
          <input
            type="text"
            value={form.name}
            onChange={setField('name')}
            className={inputClass(!!errors.name)}
          />
        </Field>
        <Field label="Unit" error={errors.unit}>
          <input
            type="text"
            value={form.unit}
            onChange={setField('unit')}
            placeholder="e.g. kg, bag, litre"
            className={inputClass(!!errors.unit)}
          />
        </Field>
        <Field label="Reorder level" error={errors.reorder_level}>
          <input
            type="number"
            min={0}
            value={form.reorder_level}
            onChange={setField('reorder_level')}
            className={inputClass(!!errors.reorder_level)}
          />
        </Field>
      </div>

      {submitError && (
        <p className="text-sm text-red-600">
          Couldn&apos;t save the material. Please check the details and try again.
        </p>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {isSaving ? 'Saving…' : isEdit ? 'Save changes' : 'Add material'}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

function inputClass(hasError: boolean) {
  return `w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${hasError ? 'border-red-400 focus:border-red-500' : 'border-slate-300 focus:border-slate-500'
    }`;
}