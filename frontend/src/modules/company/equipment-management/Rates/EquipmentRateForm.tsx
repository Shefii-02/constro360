import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  useGetEquipmentRateQuery,
  useCreateEquipmentRateMutation,
  useUpdateEquipmentRateMutation,
  type CreateEquipmentRatePayload,
  type EquipmentRateStatus,
} from './equipmentRateApi';
import { useGetEquipmentListQuery } from '../Equipments/equipmentApi';

type FormState = {
  equipment_id: number | '';
  rate: string;
  effective_from: string;
  effective_to: string;
  source: string;
  notes: string;
  status: EquipmentRateStatus;
};

const emptyForm: FormState = {
  equipment_id: '',
  rate: '',
  effective_from: '',
  effective_to: '',
  source: 'contract',
  notes: '',
  status: 'active',
};

type FieldErrors = Partial<Record<keyof FormState, string>>;

function validate(form: FormState): FieldErrors {
  const errors: FieldErrors = {};
  if (!form.equipment_id) errors.equipment_id = 'Equipment is required.';
  if (!form.rate.trim() || Number.isNaN(Number(form.rate))) errors.rate = 'Enter a valid rate.';
  if (!form.effective_from) errors.effective_from = 'Effective-from date is required.';
  if (
    form.effective_to &&
    form.effective_from &&
    new Date(form.effective_to) < new Date(form.effective_from)
  ) {
    errors.effective_to = 'Effective-to must be on or after effective-from.';
  }
  if (!form.source.trim()) errors.source = 'Source is required.';
  return errors;
}

export default function EquipmentRateForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();

  const { data: existing, isLoading: isLoadingExisting } = useGetEquipmentRateQuery(Number(id), {
    skip: !isEdit,
  });
  const { data: equipmentPage } = useGetEquipmentListQuery({ page: 1 });

  const [createRate, { isLoading: isCreating, error: createError }] = useCreateEquipmentRateMutation();
  const [updateRate, { isLoading: isUpdating, error: updateError }] = useUpdateEquipmentRateMutation();

  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (existing) {
      setForm({
        equipment_id: existing.equipment_id,
        rate: String(existing.rate),
        effective_from: existing.effective_from?.slice(0, 10) ?? '',
        effective_to: existing.effective_to?.slice(0, 10) ?? '',
        source: existing.source,
        notes: existing.notes ?? '',
        status: existing.status,
      });
    }
  }, [existing]);

  const isSaving = isCreating || isUpdating;
  const submitError = createError || updateError;

  const setField = (field: keyof FormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => setForm((f) => ({ ...f, [field]: e.target.value as any }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fieldErrors = validate(form);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    const payload: CreateEquipmentRatePayload = {
      equipment_id: Number(form.equipment_id),
      rate: Number(form.rate),
      effective_from: form.effective_from,
      source: form.source.trim(),
      notes: form.notes.trim() || undefined,
    };

    try {
      if (isEdit) {
        await updateRate({ id: Number(id), payload }).unwrap();
      } else {
        await createRate(payload).unwrap();
      }
      navigate('/equipment/equipment-rates');
    } catch {
      // submitError below renders the failure
    }
  };

  if (isEdit && isLoadingExisting) {
    return <div className="mx-auto max-w-2xl px-4 py-8 text-slate-500">Loading rate…</div>;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-slate-900">{isEdit ? 'Edit rate' : 'Add rate'}</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <Field label="Equipment" error={errors.equipment_id}>
          <select
            value={form.equipment_id}
            onChange={setField('equipment_id')}
            className={inputClass(!!errors.equipment_id)}
          >
            <option value="">Select equipment…</option>
            {equipmentPage?.data.map((e) => (
              <option key={e.id} value={e.id}>
                {e.code} — {e.name}
              </option>
            ))}
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Rate" error={errors.rate}>
            <input
              type="number"
              step="0.01"
              min={0}
              value={form.rate}
              onChange={setField('rate')}
              className={inputClass(!!errors.rate)}
            />
          </Field>
          <Field label="Source" error={errors.source}>
            <select value={form.source} onChange={setField('source')} className={inputClass(!!errors.source)}>
              <option value="contract">Contract</option>
              <option value="market">Market</option>
              <option value="internal">Internal</option>
              <option value="other">Other</option>
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Effective from" error={errors.effective_from}>
            <input
              type="date"
              value={form.effective_from}
              onChange={setField('effective_from')}
              className={inputClass(!!errors.effective_from)}
            />
          </Field>
          <Field label="Effective to" error={errors.effective_to}>
            <input
              type="date"
              value={form.effective_to}
              disabled
              title="Set automatically when a newer rate starts"
              onChange={setField('effective_to')}
              className={inputClass(!!errors.effective_to)}
            />
          </Field>
        </div>

        <p className="text-xs text-slate-500">
          The rate with the latest start date that has already begun is the active one. Older rates are closed automatically the day before a newer rate starts.
        </p>

        <Field label="Notes">
          <textarea value={form.notes} onChange={setField('notes')} rows={3} className={inputClass(false)} />
        </Field>

        {submitError && <p className="text-sm text-red-600">Couldn&apos;t save the rate. Please try again.</p>}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/equipment/equipment-rates')}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {isSaving ? 'Saving…' : isEdit ? 'Save changes' : 'Add rate'}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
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
    hasError ? 'border-red-400 focus:border-red-500' : 'border-slate-300 focus:border-slate-500'
  }`;
}
