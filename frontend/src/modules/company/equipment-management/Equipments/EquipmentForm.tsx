import React, {
  useEffect,
  useState,
} from 'react';

import {
  useGetEquipmentQuery,
  useCreateEquipmentMutation,
  useUpdateEquipmentMutation,
  type EquipmentStatus,
  type EquipmentOwnershipType,
  type CreateEquipmentPayload,
} from './equipmentApi';

import {
  useGetMaterialCategoriesQuery,
} from '../../material-management/categories/api/materialCategoryApi';

type FormState = {
  name: string;
  category: string | '';
  unit: string;
  ownership_type:
  EquipmentOwnershipType;
  description: string;
  status: EquipmentStatus;
};

const emptyForm: FormState = {
  name: '',
  category: '',
  unit: '',
  ownership_type: 'owned',
  description: '',
  status: 'available',
};

type FieldErrors =
  Partial<
    Record<
      keyof FormState,
      string
    >
  >;

function validate(
  form: FormState
): FieldErrors {
  const errors: FieldErrors = {};

  if (!form.name.trim()) {
    errors.name =
      'Name is required.';
  }

  if (!form.unit.trim()) {
    errors.unit =
      'Unit is required.';
  }

  return errors;
}

interface Props {
  equipmentId?: number;
  onSaved: () => void;
  onCancel: () => void;
}

export default function EquipmentForm({
  equipmentId,
  onSaved,
  onCancel,
}: Props) {
  const isEdit =
    !!equipmentId;

  const {
    data: existing,
    isLoading:
    isLoadingExisting,
  } =
    useGetEquipmentQuery(
      equipmentId!,
      {
        skip: !isEdit,
      }
    );

  const {
    data: materialCategoryPage,
    isLoading:
    isLoadingCategories,
  } =
    useGetMaterialCategoriesQuery({
      page: 1,
    });

  const [
    createEquipment,
    {
      isLoading:
      isCreating,
      error:
      createError,
    },
  ] =
    useCreateEquipmentMutation();

  const [
    updateEquipment,
    {
      isLoading:
      isUpdating,
      error:
      updateError,
    },
  ] =
    useUpdateEquipmentMutation();

  const [
    form,
    setForm,
  ] = useState<FormState>(
    emptyForm
  );

  const [
    errors,
    setErrors,
  ] = useState<FieldErrors>(
    {}
  );

  useEffect(() => {
    if (!existing) {
      return;
    }

    setForm({

      name:
        existing.name,

      category:
        existing.category ??
        '',

      unit:
        existing.unit,

      ownership_type:
        existing.ownership_type,

      description:
        existing.description ??
        '',

      status:
        existing.status,
    });
  }, [existing]);

  const isSaving =
    isCreating ||
    isUpdating;

  const submitError =
    createError ||
    updateError;

  const setField =
    (
      field: keyof FormState
    ) =>
      (
        e:
          React.ChangeEvent<
            HTMLInputElement |
            HTMLTextAreaElement |
            HTMLSelectElement
          >
      ) => {
        setForm(
          (current) => ({
            ...current,

            [field]:
              field ===
                'category'
                ? e.target.value
                  ? Number(
                    e.target.value
                  )
                  : ''
                : e.target.value,
          })
        );
      };

  const handleSubmit =
    async (
      e: React.FormEvent
    ) => {
      e.preventDefault();

      const fieldErrors =
        validate(form);

      setErrors(
        fieldErrors
      );

      if (
        Object.keys(
          fieldErrors
        ).length
      ) {
        return;
      }

      const payload:
        CreateEquipmentPayload =
      {

        name:
          form.name.trim(),

        category:
          form.category ===
            ''
            ? ''
            : form.category,

        unit:
          form.unit.trim(),

        ownership_type:
          form.ownership_type,

        description:
          form.description.trim() ||
          undefined,

        status:
          form.status,
      };

      try {
        if (isEdit) {
          await updateEquipment({
            id: equipmentId!,
            payload,
          }).unwrap();
        } else {
          await createEquipment(
            payload
          ).unwrap();
        }

        onSaved();
      } catch {
        // API error displayed below
      }
    };

  if (
    isEdit &&
    isLoadingExisting
  ) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        Loading equipment...
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >
    

      {/* Name */}
      <Field
        label="Equipment name"
        required
        error={errors.name}
      >
        <input
          type="text"
          value={form.name}
          onChange={setField('name')}
          placeholder="JCB Excavator"
          className={inputClass(
            !!errors.name
          )}
        />
      </Field>


        {/*   Unit */}

      <Field
        label="Unit"
        required
        error={errors.unit}
      >
        <input
          type="text"
          value={form.unit}
          onChange={setField('unit')}
          placeholder="hour, day, trip"
          className={inputClass(
            !!errors.unit
          )}
        />
      </Field>


      {/* Material Category */}
      <Field
        label="Vendor category"
      >
        <select
          value={
            form.category
          }
          onChange={setField(
            'category'
          )}
          disabled={
            isLoadingCategories
          }
          className={inputClass(
            false
          )}
        >
          <option value="">
            Select category
          </option>

          {materialCategoryPage?.data.map(
            (category) => (
              <option
                key={category.id}
                value={category.id}
              >
                {category.code
                  ? `${category.code} - ${category.name}`
                  : category.name}
              </option>
            )
          )}
        </select>

        {isLoadingCategories && (
          <p className="mt-1 text-xs text-slate-400">
            Loading categories...
          </p>
        )}
      </Field>

      {/* Ownership */}
      <Field label="Ownership type">
        <select
          value={
            form.ownership_type
          }
          onChange={setField(
            'ownership_type'
          )}
          className={inputClass(
            false
          )}
        >
          <option value="owned">
            Owned
          </option>

          <option value="rented">
            Rented
          </option>

          <option value="leased">
            Leased
          </option>
        </select>
      </Field>

      {/* Status */}
      <Field label="Status">
        <select
          value={form.status}
          onChange={setField(
            'status'
          )}
          className={inputClass(
            false
          )}
        >
          <option value="available">
            Available
          </option>

          <option value="in_use">
            In use
          </option>

          <option value="maintenance">
            Maintenance
          </option>

          <option value="maintenance">
            Retired
          </option>

        </select>
      </Field>

      {/* Description */}
      <Field label="Description">
        <textarea
          value={
            form.description
          }
          onChange={setField(
            'description'
          )}
          rows={4}
          placeholder="Optional equipment description..."
          className={inputClass(
            false
          )}
        />
      </Field>

      {/* Error */}
      {submitError && (
        <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
          Could not save equipment.
          Please check the entered
          information and try again.
        </div>
      )}

      {/* Buttons */}
      <div className="flex justify-end gap-3 border-t pt-5">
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
            ? 'Saving...'
            : isEdit
              ? 'Save changes'
              : 'Create equipment'}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}

        {required && (
          <span className="ml-1 text-red-500">
            *
          </span>
        )}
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
    w-full rounded-md border px-3 py-2
    text-sm text-slate-800
    focus:outline-none
    ${hasError
      ? 'border-red-400 focus:border-red-500'
      : 'border-slate-300 focus:border-slate-500'
    }
  `;
}