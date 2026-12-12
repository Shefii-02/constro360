import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  useGetBoqItemMasterQuery,
  useCreateBoqItemMasterMutation,
  useUpdateBoqItemMasterMutation,
  type BoqItemMasterStatus,
  type CreateBoqItemMasterPayload,
} from './boqItemMasterApi';

type FormState = {
  code: string;
  name: string;
  category: string;
  description: string;
  unit: string;
  default_rate: string;
  default_specification: string;
  status: BoqItemMasterStatus;
};

const emptyForm: FormState = {
  code: '',
  name: '',
  category: '',
  description: '',
  unit: '',
  default_rate: '',
  default_specification: '',
  status: 'active',
};

type FieldErrors = Partial<Record<keyof FormState, string>>;

function validate(form: FormState): FieldErrors {
  const errors: FieldErrors = {};
  if (!form.code.trim()) errors.code = 'Code is required.';
  if (!form.name.trim()) errors.name = 'Name is required.';
  if (!form.unit.trim()) errors.unit = 'Unit is required.';
  if (!form.category.trim()) errors.category = 'Category is required.';
  if (form.default_rate !== '' && !(Number(form.default_rate) >= 0)) errors.default_rate = 'Rate must be zero or more.';
  return errors;
}

export default function BoqItemMasterForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();

  const { data: existing, isLoading: isLoadingExisting } = useGetBoqItemMasterQuery(
    Number(id),
    { skip: !isEdit }
  );

  const [createItem, { isLoading: isCreating, error: createError }] =
    useCreateBoqItemMasterMutation();
  const [updateItem, { isLoading: isUpdating, error: updateError }] =
    useUpdateBoqItemMasterMutation();

  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (existing) {
      setForm({
        code: existing.code,
        name: existing.name,
        category: existing.category ?? '',
        description: existing.description ?? '',
        unit: existing.unit,
        default_rate: existing.default_rate != null ? String(existing.default_rate) : '',
        default_specification: existing.default_specification ?? '',
        status: existing.status,
      });
    }
  }, [existing]);

  const isSaving = isCreating || isUpdating;
  const submitError = createError || updateError;

  const setField = (field: keyof FormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fieldErrors = validate(form);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    const payload: CreateBoqItemMasterPayload = {
      code: form.code.trim(),
      name: form.name.trim(),
      unit: form.unit.trim(),
      default_rate: form.default_rate !== '' ? Number(form.default_rate) : undefined,
      status: form.status,
      category: form.category.trim() || undefined,
      description: form.description.trim() || undefined,
      default_specification: form.default_specification.trim() || undefined,
    };

    try {
      if (isEdit) {
        await updateItem({ id: Number(id), payload }).unwrap();
      } else {
        await createItem(payload).unwrap();
      }
      navigate('/estimation/boq-item-masters');
    } catch {
      // submitError below renders the server-side failure
    }
  };

  if (isEdit && isLoadingExisting) {
    return <div className="mx-auto max-w-2xl px-4 py-8 text-slate-500">Loading item…</div>;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-slate-900">
        {isEdit ? 'Edit BOQ item' : 'Add BOQ item'}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {isEdit ? 'Update the details for this item.' : 'Create a new master item.'}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Code" error={errors.code}>
            <input
              type="text"
              value={form.code}
              onChange={setField('code')}
              className={inputClass(!!errors.code)}
            />
          </Field>
          <Field label="Unit" error={errors.unit}>
            <input
              type="text"
              value={form.unit}
              onChange={setField('unit')}
              placeholder="e.g. m3, kg, nos"
              className={inputClass(!!errors.unit)}
            />
          </Field>
        </div>

        <Field label="Default rate (₹ per unit)" error={errors.default_rate}>
          <input
            type="number"
            min={0}
            step="0.01"
            value={form.default_rate}
            onChange={setField('default_rate')}
            placeholder="Used to pre-fill BOQ lines"
            className={inputClass(!!errors.default_rate)}
          />
        </Field>

        <Field label="Name" error={errors.name}>
          <input
            type="text"
            value={form.name}
            onChange={setField('name')}
            className={inputClass(!!errors.name)}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Category" error={errors.category}>
            <input
              type="text"
              value={form.category}
              onChange={setField('category')}
              list="boq-master-categories"
              className={inputClass(!!errors.category)}
            />
            <datalist id="boq-master-categories">
              {['Earthwork', 'Concrete', 'Masonry', 'Steel', 'Plaster & finishes', 'Flooring', 'Painting', 'Plumbing', 'Electrical', 'Doors & windows', 'Waterproofing', 'External works'].map((c) => <option key={c} value={c} />)}
            </datalist>
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={setField('status')} className={inputClass(false)}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </Field>
        </div>

        <Field label="Description">
          <textarea
            value={form.description}
            onChange={setField('description')}
            rows={3}
            className={inputClass(false)}
          />
        </Field>

        <Field label="Default specification">
          <textarea
            value={form.default_specification}
            onChange={setField('default_specification')}
            rows={3}
            className={inputClass(false)}
          />
        </Field>

        {submitError && (
          <p className="text-sm text-red-600">
            Couldn&apos;t save the item. Please check the details and try again.
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/estimation/boq-item-masters')}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {isSaving ? 'Saving…' : isEdit ? 'Save changes' : 'Create item'}
          </button>
        </div>
      </form>
    </div>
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
  return `w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${
    hasError
      ? 'border-red-400 focus:border-red-500'
      : 'border-slate-300 focus:border-slate-500'
  }`;
}
