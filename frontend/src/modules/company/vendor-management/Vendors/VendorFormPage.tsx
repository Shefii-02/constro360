import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  useGetVendorQuery,
  useCreateVendorMutation,
  useUpdateVendorMutation,
  type CreateVendorPayload,
  type VendorStatus,
} from './vendorApi';
import { useGetVendorCategoriesQuery } from '../Categories/vendorCategoryApi';

type FormState = {
  name: string;
  category_id: number | '';
  gstin: string;
  tax_number: string;
  contact_person: string;
  email: string;
  phone: string;
  alternate_phone: string;
  address: string;
  notes: string;
  status: VendorStatus;
  onboarded_at: string;
};

const emptyForm: FormState = {
  name: '',
  category_id: '',
  gstin: '',
  tax_number: '',
  contact_person: '',
  email: '',
  phone: '',
  alternate_phone: '',
  address: '',
  notes: '',
  status: 'active',
  onboarded_at: '',
};

type FieldErrors = Partial<Record<keyof FormState, string>>;

function validate(form: FormState): FieldErrors {
  const errors: FieldErrors = {};
  if (!form.name.trim()) errors.name = 'Name is required.';
  if (!form.category_id) errors.category_id = 'Category is required.';
  if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) errors.email = 'Enter a valid email.';
  return errors;
}

export default function VendorFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();

  const { data: existing, isLoading: isLoadingExisting } = useGetVendorQuery(Number(id), {
    skip: !isEdit,
  });
  const { data: categoryPage } = useGetVendorCategoriesQuery({ page: 1 });

  const [createVendor, { isLoading: isCreating, error: createError }] = useCreateVendorMutation();
  const [updateVendor, { isLoading: isUpdating, error: updateError }] = useUpdateVendorMutation();

  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (existing) {
      setForm({
        name: existing.name,
        category_id: existing.category_id,
        gstin: existing.gstin ?? '',
        tax_number: existing.tax_number ?? '',
        contact_person: existing.contact_person ?? '',
        email: existing.email ?? '',
        phone: existing.phone ?? '',
        alternate_phone: existing.alternate_phone ?? '',
        address: existing.address ?? '',
        notes: existing.notes ?? '',
        status: existing.status,
        onboarded_at: existing.onboarded_at?.slice(0, 10) ?? '',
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

    const payload: CreateVendorPayload = {
      name: form.name.trim(),
      category_id: Number(form.category_id),
      status: form.status,
      gstin: form.gstin.trim() || undefined,
      tax_number: form.tax_number.trim() || undefined,
      contact_person: form.contact_person.trim() || undefined,
      email: form.email.trim() || undefined,
      phone: form.phone.trim() || undefined,
      alternate_phone: form.alternate_phone.trim() || undefined,
      address: form.address.trim() || undefined,
      notes: form.notes.trim() || undefined,
      onboarded_at: form.onboarded_at || undefined,
    };

    try {
      if (isEdit) {
        await updateVendor({ id: Number(id), payload }).unwrap();
        navigate(`/vendors/vendors`);
      } else {
        await createVendor(payload).unwrap();
        // Send them straight to the tab-based detail page to add
        // agreements, documents, rates, etc.
        navigate(`/vendors/vendors`);
      }
    } catch {
      // submitError below renders the failure
    }
  };

  if (isEdit && isLoadingExisting) {
    return <div className="mx-auto max-w-2xl px-4 py-8 text-slate-500">Loading vendor…</div>;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-slate-900">{isEdit ? 'Edit vendor' : 'Add vendor'}</h1>
      <p className="mt-1 text-sm text-slate-500">
        {isEdit
          ? 'Update this vendor\u2019s basic details.'
          : 'Basic details first — agreements, documents, rates, and scorecards live on the vendor\u2019s detail page after it\u2019s created.'}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">



        <Field label="Name" error={errors.name}>
          <input type="text" value={form.name} onChange={setField('name')} className={inputClass(!!errors.name)} />
        </Field>


        <div className="grid grid-cols-2 gap-4">
          <Field label="Contact person">
            <input
              type="text"
              value={form.contact_person}
              onChange={setField('contact_person')}
              className={inputClass(false)}
            />
          </Field>


          <Field label="Email" error={errors.email}>
            <input type="email" value={form.email} onChange={setField('email')} className={inputClass(!!errors.email)} />
          </Field>
          <Field label="Onboarded on">
            <input
              type="date"
              value={form.onboarded_at}
              onChange={setField('onboarded_at')}
              className={inputClass(false)}
            />
          </Field>
        </div>




        <div className="grid grid-cols-2 gap-4">
          <Field label="Phone">
            <input type="text" value={form.phone} onChange={setField('phone')} className={inputClass(false)} />
          </Field>
          <Field label="Alternate phone">
            <input
              type="text"
              value={form.alternate_phone}
              onChange={setField('alternate_phone')}
              className={inputClass(false)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="GSTIN">
            <input type="text" value={form.gstin} onChange={setField('gstin')} className={inputClass(false)} />
          </Field>
          <Field label="Tax number">
            <input type="text" value={form.tax_number} onChange={setField('tax_number')} className={inputClass(false)} />
          </Field>
        </div>

        <Field label="Address">
          <textarea value={form.address} onChange={setField('address')} rows={2} className={inputClass(false)} />
        </Field>

        <Field label="Notes">
          <textarea value={form.notes} onChange={setField('notes')} rows={3} className={inputClass(false)} />
        </Field>


        <div className="grid grid-cols-2 gap-4">
          <Field label="Category" error={errors.category_id}>
            <select
              value={form.category_id}
              onChange={setField('category_id')}
              className={inputClass(!!errors.category_id)}
            >
              <option value="">Select category…</option>
              {categoryPage?.data.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={setField('status')} className={inputClass(false)}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="blacklisted">Blacklisted</option>
            </select>
          </Field>
        </div>

        {submitError && <p className="text-sm text-red-600">Couldn&apos;t save the vendor. Please try again.</p>}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/vendors/vendors')}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {isSaving ? 'Saving…' : isEdit ? 'Save changes' : 'Create vendor'}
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
  return `w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${hasError ? 'border-red-400 focus:border-red-500' : 'border-slate-300 focus:border-slate-500'
    }`;
}
