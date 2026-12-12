import React, { useEffect, useState } from 'react';

import {
  useCreateLabourRateMutation,
  useUpdateLabourRateMutation,
  type LabourRate,
  type LabourRateStatus,
} from './labourRateApi';

import { useGetLabourTypesQuery } from '../LabourTypes/labourTypeApi';

import { Button } from '../../shared/components/ui';

type Props = {
  rate?: LabourRate | null;
  onSaved: () => void;
  onClose: () => void;
};

type FormState = {
  labour_type_id: number | '';
  rate: string;
  effective_from: string;
  effective_to: string;
  source: string;
  notes: string;
  status: LabourRateStatus;
};

const emptyForm: FormState = {
  labour_type_id: '',
  rate: '',
  effective_from: '',
  effective_to: '',
  source: 'contract',
  notes: '',
  status: 'active',
};

type FieldErrors =
  Partial<Record<keyof FormState, string>>;

function validate(form: FormState): FieldErrors {
  const errors: FieldErrors = {};

  if (!form.labour_type_id) {
    errors.labour_type_id =
      'Labour type is required.';
  }

  if (
    !form.rate.trim() ||
    Number.isNaN(Number(form.rate)) ||
    Number(form.rate) < 0
  ) {
    errors.rate =
      'Enter a valid rate.';
  }

  if (!form.effective_from) {
    errors.effective_from =
      'Effective-from date is required.';
  }

  if (
    form.effective_to &&
    form.effective_from &&
    new Date(form.effective_to) <
      new Date(form.effective_from)
  ) {
    errors.effective_to =
      'Effective-to must be on or after effective-from.';
  }

  if (!form.source.trim()) {
    errors.source =
      'Source is required.';
  }

  return errors;
}

export default function LabourRateForm({
  rate,
  onSaved,
  onClose,
}: Props) {
  const isEdit = !!rate;

  const { data: typePage } =
    useGetLabourTypesQuery({
      page: 1,
    });

  const [
    createRate,
    {
      isLoading: isCreating,
      error: createError,
    },
  ] = useCreateLabourRateMutation();

  const [
    updateRate,
    {
      isLoading: isUpdating,
      error: updateError,
    },
  ] = useUpdateLabourRateMutation();

  const [form, setForm] =
    useState<FormState>(emptyForm);

  const [errors, setErrors] =
    useState<FieldErrors>({});

  useEffect(() => {
    if (rate) {
      setForm({
        labour_type_id:
          rate.labour_type_id,

        rate: String(rate.rate),

        effective_from:
          rate.effective_from?.slice(0, 10) ?? '',

        effective_to:
          rate.effective_to?.slice(0, 10) ?? '',

        source: rate.source,

        notes: rate.notes ?? '',

        status: rate.status,
      });
    } else {
      setForm({
        ...emptyForm,
      });
    }

    setErrors({});
  }, [rate]);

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
        [field]:
          e.target.value,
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

    const fieldErrors =
      validate(form);

    setErrors(fieldErrors);

    if (
      Object.keys(fieldErrors).length
    ) {
      return;
    }

    const payload = {
      labour_type_id:
        Number(form.labour_type_id),

      rate:
        Number(form.rate),

      effective_from:
        form.effective_from,

      effective_to:
        form.effective_to ||
        undefined,

      source:
        form.source.trim(),

      notes:
        form.notes.trim() ||
        undefined,

      status:
        form.status,
    };

    try {
      if (isEdit && rate) {
        await updateRate({
          id: rate.id,
          payload,
        }).unwrap();
      } else {
        await createRate(
          payload
        ).unwrap();
      }

      onSaved();
    } catch {
      // API error shown below
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      <Field
        label="Labour Type"
        error={errors.labour_type_id}
      >
        <select
          value={form.labour_type_id}
          onChange={setField(
            'labour_type_id'
          )}
          className={inputClass(
            !!errors.labour_type_id
          )}
        >
          <option value="">
            Select labour type...
          </option>

          {typePage?.data.map(
            (type) => (
              <option
                key={type.id}
                value={type.id}
              >
                {type.code} — {type.name}
              </option>
            )
          )}
        </select>
      </Field>

      <div className="grid grid-cols-2 gap-4">

        <Field
          label="Rate"
          error={errors.rate}
        >
          <input
            type="number"
            step="0.01"
            min="0"
            value={form.rate}
            onChange={setField(
              'rate'
            )}
            className={inputClass(
              !!errors.rate
            )}
          />
        </Field>

        <Field
          label="Source"
          error={errors.source}
        >
          <select
            value={form.source}
            onChange={setField(
              'source'
            )}
            className={inputClass(
              !!errors.source
            )}
          >
            <option value="contract">
              Contract
            </option>

            <option value="market">
              Market
            </option>

            <option value="internal">
              Internal
            </option>

            <option value="other">
              Other
            </option>
          </select>
        </Field>

      </div>

      <div className="grid grid-cols-2 gap-4">

        <Field
          label="Effective From"
          error={
            errors.effective_from
          }
        >
          <input
            type="date"
            value={
              form.effective_from
            }
            onChange={setField(
              'effective_from'
            )}
            className={inputClass(
              !!errors.effective_from
            )}
          />
        </Field>

        <Field
          label="Effective To"
          error={
            errors.effective_to
          }
        >
          <input
            type="date"
            value={
              form.effective_to
            }
            onChange={setField(
              'effective_to'
            )}
            className={inputClass(
              !!errors.effective_to
            )}
          />
        </Field>

      </div>

      <Field label="Status">
        <select
          value={form.status}
          onChange={setField(
            'status'
          )}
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

      <Field label="Notes">
        <textarea
          value={form.notes}
          onChange={setField(
            'notes'
          )}
          rows={4}
          className={inputClass(false)}
        />
      </Field>

      {submitError && (
        <p className="text-sm text-[--rust]">
          Couldn't save the labour
          rate. Please check the
          details and try again.
        </p>
      )}

      <div className="flex justify-end gap-3 pt-4">

        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
          disabled={isSaving}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          variant="primary"
          disabled={isSaving}
        >
          {isSaving
            ? 'Saving...'
            : isEdit
              ? 'Save Changes'
              : 'Add Rate'}
        </Button>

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
      <span className="mb-1 block text-sm font-medium text-[--ink]">
        {label}
      </span>

      {children}

      {error && (
        <span className="mt-1 block text-xs text-[--rust]">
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
    w-full rounded-md border
    px-3 py-2 text-sm
    bg-white
    focus:outline-none
    ${
      hasError
        ? 'border-red-400 focus:border-red-500'
        : 'border-[--line] focus:border-[--navy]'
    }
  `;
}