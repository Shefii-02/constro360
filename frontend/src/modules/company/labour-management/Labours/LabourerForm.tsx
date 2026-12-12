import React, {
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  useGetLabourerQuery,
  useCreateLabourerMutation,
  useUpdateLabourerMutation,
  type LabourerStatus,
  type CreateLabourerPayload,
} from './labourerApi';

import { useGetSkillCategoriesQuery } from '../SkillCategories/skillCategoryApi';

interface LabourerFormProps {
  labourerId?: number;
  presetSkillCategoryId?: number;
  onSaved: () => void;
  onCancel: () => void;
}

interface FormState {
  name: string;
  phone: string;
  skill_category_id: number | '';
  id_proof_no: string;
  join_date: string;
  status: LabourerStatus;
  sub_skill_ids: number[];
}

const emptyForm: FormState = {
  name: '',
  phone: '',
  skill_category_id: '',
  id_proof_no: '',
  join_date: '',
  status: 'active',
  sub_skill_ids: [],
};

type FieldErrors = Partial<
  Record<keyof FormState, string>
>;

function validate(
  form: FormState
): FieldErrors {
  const errors: FieldErrors = {};

  if (!form.name.trim()) {
    errors.name = 'Name is required.';
  }

  if (!form.phone.trim()) {
    errors.phone = 'Phone is required.';
  }

  if (!form.skill_category_id) {
    errors.skill_category_id =
      'Primary skill is required.';
  }

  if (!form.join_date) {
    errors.join_date =
      'Join date is required.';
  }

  return errors;
}

export default function LabourerForm({
  labourerId,
  presetSkillCategoryId,
  onSaved,
  onCancel,
}: LabourerFormProps) {
  const isEdit = !!labourerId;

  const {
    data: existing,
    isLoading: isLoadingExisting,
  } = useGetLabourerQuery(
    labourerId as number,
    {
      skip: !isEdit,
    }
  );

  const {
    data: skillPage,
    isLoading: isLoadingSkills,
  } = useGetSkillCategoriesQuery({
    page: 1,
  });

  const [
    createLabourer,
    {
      isLoading: isCreating,
      error: createError,
    },
  ] = useCreateLabourerMutation();

  const [
    updateLabourer,
    {
      isLoading: isUpdating,
      error: updateError,
    },
  ] = useUpdateLabourerMutation();

  const [form, setForm] =
    useState<FormState>({
      ...emptyForm,
      skill_category_id:
        presetSkillCategoryId ?? '',
    });

  const [errors, setErrors] =
    useState<FieldErrors>({});

  /*
   * Load existing labourer while editing.
   */
  useEffect(() => {
    if (!existing) return;

    setForm({
      name: existing.name ?? '',
      phone: existing.phone ?? '',
      skill_category_id:
        existing.skill_category_id,
      id_proof_no:
        existing.id_proof_no ?? '',
      join_date:
        existing.join_date?.slice(0, 10) ?? '',
      status: existing.status,
      sub_skill_ids:
        existing.skills?.map(
          (skill) => skill.id
        ) ?? [],
    });
  }, [existing]);

  /*
   * Available sub skills.
   *
   * PRIMARY SKILL IS REMOVED.
   */
  const subSkillOptions = useMemo(() => {
    const primaryId =
      Number(form.skill_category_id);

    return (
      skillPage?.data ?? []
    ).filter(
      (skill) =>
        skill.id !== primaryId
    );
  }, [
    skillPage,
    form.skill_category_id,
  ]);

  /*
   * If primary skill changes,
   * remove it from selected sub skills.
   */
  useEffect(() => {
    if (!form.skill_category_id) {
      return;
    }

    const primaryId =
      Number(form.skill_category_id);

    setForm((current) => ({
      ...current,

      sub_skill_ids:
        current.sub_skill_ids.filter(
          (id) => id !== primaryId
        ),
    }));
  }, [form.skill_category_id]);

  const isSaving =
    isCreating || isUpdating;

  const submitError =
    createError || updateError;

  const setField = (
    field: keyof FormState
  ) => (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement
    >
  ) => {
    setForm((current) => ({
      ...current,
      [field]: event.target.value,
    }));
  };

  const toggleSubSkill = (
    skillId: number
  ) => {
    setForm((current) => ({
      ...current,

      sub_skill_ids:
        current.sub_skill_ids.includes(
          skillId
        )
          ? current.sub_skill_ids.filter(
              (id) => id !== skillId
            )
          : [
              ...current.sub_skill_ids,
              skillId,
            ],
    }));
  };

  const handleSubmit = async (
    event: React.FormEvent
  ) => {
    event.preventDefault();

    const fieldErrors =
      validate(form);

    setErrors(fieldErrors);

    if (
      Object.keys(fieldErrors).length
    ) {
      return;
    }

    const primarySkillId =
      Number(form.skill_category_id);

    const payload: CreateLabourerPayload =
      {
        name: form.name.trim(),
        phone: form.phone.trim(),

        skill_category_id:
          primarySkillId,

        id_proof_no:
          form.id_proof_no.trim() ||
          undefined,

        join_date:
          form.join_date,

        status:
          form.status,

        /*
         * Safety:
         * never send primary skill
         * as a sub skill.
         */
        sub_skill_ids:
          form.sub_skill_ids.filter(
            (id) =>
              id !== primarySkillId
          ),
      };

    try {
      if (isEdit) {
        await updateLabourer({
          id: labourerId!,
          payload,
        }).unwrap();
      } else {
        await createLabourer(
          payload
        ).unwrap();
      }

      onSaved();
    } catch {
      // RTK Query error rendered below
    }
  };

  if (
    isEdit &&
    isLoadingExisting
  ) {
    return (
      <div className="py-8 text-center text-sm text-slate-500">
        Loading labourer...
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      {/* Name / Phone */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Name"
          error={errors.name}
        >
          <input
            type="text"
            value={form.name}
            onChange={setField('name')}
            className={inputClass(
              !!errors.name
            )}
          />
        </Field>

        <Field
          label="Phone"
          error={errors.phone}
        >
          <input
            type="text"
            value={form.phone}
            onChange={setField('phone')}
            className={inputClass(
              !!errors.phone
            )}
          />
        </Field>
      </div>

      {/* ID / Join date */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="ID proof no.">
          <input
            type="text"
            value={form.id_proof_no}
            onChange={setField(
              'id_proof_no'
            )}
            className={inputClass(false)}
          />
        </Field>

        <Field
          label="Join date"
          error={errors.join_date}
        >
          <input
            type="date"
            value={form.join_date}
            onChange={setField(
              'join_date'
            )}
            className={inputClass(
              !!errors.join_date
            )}
          />
        </Field>
      </div>

      {/* Primary / Status */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Primary skill"
          error={
            errors.skill_category_id
          }
        >
          <select
            value={
              form.skill_category_id
            }
            onChange={setField(
              'skill_category_id'
            )}
            disabled={
              !!presetSkillCategoryId
            }
            className={`${inputClass(
              !!errors.skill_category_id
            )} disabled:bg-slate-100`}
          >
            <option value="">
              Select primary skill
            </option>

            {skillPage?.data.map(
              (skill) => (
                <option
                  key={skill.id}
                  value={skill.id}
                >
                  {skill.name}
                </option>
              )
            )}
          </select>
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

      {/* Sub skills */}
      <div>
        <div className="mb-2">
          <span className="text-sm font-medium text-slate-700">
            Other skills
          </span>

          <span className="ml-2 text-xs text-slate-400">
            Select multiple
          </span>
        </div>

        {!form.skill_category_id ? (
          <div className="rounded-md border border-dashed border-slate-300 p-4 text-sm text-slate-400">
            Select a primary skill first.
          </div>
        ) : isLoadingSkills ? (
          <div className="text-sm text-slate-400">
            Loading skills...
          </div>
        ) : subSkillOptions.length ===
          0 ? (
          <div className="rounded-md border border-dashed border-slate-300 p-4 text-sm text-slate-400">
            No other skill categories available.
          </div>
        ) : (
          <div className="flex flex-wrap gap-2 rounded-md border border-slate-200 p-3">
            {subSkillOptions.map(
              (skill) => {
                const checked =
                  form.sub_skill_ids.includes(
                    skill.id
                  );

                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() =>
                      toggleSubSkill(
                        skill.id
                      )
                    }
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      checked
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-300 bg-white text-slate-600 hover:border-slate-500'
                    }`}
                  >
                    {skill.name}
                  </button>
                );
              }
            )}
          </div>
        )}
      </div>

      {submitError && (
        <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
          Couldn't save labourer.
          Please check the details and
          try again.
        </div>
      )}

      <div className="flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isSaving}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {isSaving
            ? 'Saving...'
            : isEdit
              ? 'Save changes'
              : 'Add labourer'}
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
  return `w-full rounded-md border px-3 py-2 text-sm outline-none ${
    hasError
      ? 'border-red-400 focus:border-red-500'
      : 'border-slate-300 focus:border-slate-500'
  }`;
}