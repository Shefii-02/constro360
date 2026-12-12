import React, { useEffect, useState } from 'react';

import {
  useCreateLabourTypeMutation,
  useUpdateLabourTypeMutation,
  type LabourType,
  type LabourTypeStatus,
} from './labourTypeApi';

interface LabourTypeFormProps {
  labourType?: LabourType | null;
  onSaved: () => void;
  onCancel: () => void;
}

type FormState = {
  code: string;
  name: string;
  category: string;
  unit: string;
  description: string;
  status: LabourTypeStatus;
};

const emptyForm: FormState = {
  code: '',
  name: '',
  category: '',
  unit: '',
  description: '',
  status: 'active',
};

type FieldErrors = Partial<
  Record<keyof FormState, string>
>;

function validate(
  form: FormState
): FieldErrors {
  const errors: FieldErrors = {};

  if (!form.code.trim()) {
    errors.code = 'Code is required.';
  }

  if (!form.name.trim()) {
    errors.name = 'Name is required.';
  }

  if (!form.unit.trim()) {
    errors.unit = 'Unit is required.';
  }

  return errors;
}

export default function LabourTypeForm({
  labourType,
  onSaved,
  onCancel,
}: LabourTypeFormProps) {
  const isEdit = !!labourType;

  const [form, setForm] =
    useState<FormState>(emptyForm);

  const [errors, setErrors] =
    useState<FieldErrors>({});

  const [
    createLabourType,
    {
      isLoading: isCreating,
      error: createError,
    },
  ] = useCreateLabourTypeMutation();

  const [
    updateLabourType,
    {
      isLoading: isUpdating,
      error: updateError,
    },
  ] = useUpdateLabourTypeMutation();

  useEffect(() => {
    if (labourType) {
      setForm({
        code: labourType.code,
        name: labourType.name,
        category: labourType.category ?? '',
        unit: labourType.unit,
        description: labourType.description ?? '',
        status: labourType.status,
      });
    } else {
      setForm(emptyForm);
    }

    setErrors({});
  }, [labourType]);

  const isSaving =
    isCreating || isUpdating;

  const submitError =
    createError || updateError;

  const setField =
    (field: keyof FormState) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement |
        HTMLTextAreaElement |
        HTMLSelectElement
      >
    ) => {
      setForm((current) => ({
        ...current,
        [field]: e.target.value,
      }));

      setErrors((current) => ({
        ...current,
        [field]: undefined,
      }));
    };

  async function handleSubmit(
    e: React.FormEvent
  ) {
    e.preventDefault();

    const fieldErrors = validate(form);

    setErrors(fieldErrors);

    if (Object.keys(fieldErrors).length) {
      return;
    }

    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      unit: form.unit.trim(),
      category:
        form.category.trim() || undefined,
      description:
        form.description.trim() || undefined,
      status: form.status,
    };

    try {
      if (isEdit && labourType) {
        await updateLabourType({
          id: labourType.id,
          payload,
        }).unwrap();
      } else {
        await createLabourType(payload).unwrap();
      }

      onSaved();
    } catch {
      // RTK error shown below
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      <div className="grid grid-cols-2 gap-4">

        <Field
          label="Code"
          error={errors.code}
        >
          <input
            type="text"
            value={form.code}
            onChange={setField('code')}
            placeholder="e.g. LAB-MASON"
            className={inputClass(
              !!errors.code
            )}
          />
        </Field>

        <Field
          label="Unit"
          error={errors.unit}
        >
          <input
            type="text"
            value={form.unit}
            onChange={setField('unit')}
            placeholder="day / hour"
            className={inputClass(
              !!errors.unit
            )}
          />
        </Field>

      </div>

      <Field
        label="Labour Type"
        error={errors.name}
      >
        <input
          type="text"
          value={form.name}
          onChange={setField('name')}
          placeholder="Mason"
          className={inputClass(
            !!errors.name
          )}
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">

        <Field label="Category">
          <input
            type="text"
            value={form.category}
            onChange={setField('category')}
            placeholder="Civil"
            className={inputClass(false)}
          />
        </Field>

        <Field label="Status">
          <select
            value={form.status}
            onChange={setField('status')}
            className={inputClass(false)}
          >
            <option value="active">
              Active
            </option>

            <option value="inactive">
              Inactive
            </option>
          </select>
        </Field>

      </div>

      <Field label="Description">
        <textarea
          value={form.description}
          onChange={setField(
            'description'
          )}
          rows={4}
          placeholder="Description..."
          className={inputClass(false)}
        />
      </Field>

      {submitError && (
        <p className="text-sm text-red-600">
          Couldn&apos;t save the labour type.
          Please check the details and try again.
        </p>
      )}

      <div className="flex justify-end gap-3 pt-2">

        <button
          type="button"
          onClick={onCancel}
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
          {isSaving
            ? 'Saving…'
            : isEdit
              ? 'Save changes'
              : 'Add labour type'}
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

      <span className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </span>

      {children}

      {error && (
        <span className="mt-1 block text-xs text-red-600">
          {error}
        </span>
      )}

    </label>
  );
}

function inputClass(
  hasError: boolean
) {
  return `
    w-full rounded-md border px-3 py-2 text-sm
    focus:outline-none
    ${
      hasError
        ? 'border-red-400 focus:border-red-500'
        : 'border-slate-300 focus:border-slate-500'
    }
  `;
}