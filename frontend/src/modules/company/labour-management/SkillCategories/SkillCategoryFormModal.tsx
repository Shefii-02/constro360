import React, { useEffect, useState } from 'react';
import {
  useCreateSkillCategoryMutation,
  useUpdateSkillCategoryMutation,
  type SkillCategory,
} from './skillCategoryApi';

const JOB_TYPES = [
  { value: 'skilled', label: 'Skilled' },
  { value: 'semi_skilled', label: 'Semi-skilled' },
  { value: 'unskilled', label: 'Unskilled' },
];

interface SkillCategoryFormProps {
  category?: SkillCategory | null;
  onSaved: () => void;
  onClose: () => void;
}

export default function SkillCategoryForm({
  category,
  onSaved,
  onClose,
}: SkillCategoryFormProps) {
  const isEdit = !!category;

  const [name, setName] = useState('');
  const [jobType, setJobType] = useState('');

  const [errors, setErrors] = useState<{
    name?: string;
    jobType?: string;
  }>({});

  const [
    createCategory,
    { isLoading: isCreating, error: createError },
  ] = useCreateSkillCategoryMutation();

  const [
    updateCategory,
    { isLoading: isUpdating, error: updateError },
  ] = useUpdateSkillCategoryMutation();

  useEffect(() => {
    setName(category?.name ?? '');
    setJobType(category?.job_type ?? '');
    setErrors({});
  }, [category]);

  const isSaving = isCreating || isUpdating;
  const submitError = createError || updateError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors: typeof errors = {};

    if (!jobType.trim()) {
      nextErrors.jobType = 'Job Type is required.';
    }

    if (!name.trim()) {
      nextErrors.name = 'Skill category name is required.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    try {
      if (isEdit && category) {
        await updateCategory({
          id: category.id,
          payload: {
            job_type: jobType.trim(),
            name: name.trim(),
          },
        }).unwrap();
      } else {
        await createCategory({
          job_type: jobType.trim(),
          name: name.trim(),
        }).unwrap();
      }

      onSaved();
    } catch {
      // API error shown below
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* Job Type */}
      <div>
        <label htmlFor="skill-category-job-type" className="mb-1 block text-sm font-medium text-[--ink]">
          Job Type
        </label>

        <select
          id="skill-category-job-type"
          value={jobType}
          onChange={(e) => {
            setJobType(e.target.value);

            if (errors.jobType) {
              setErrors((prev) => ({
                ...prev,
                jobType: undefined,
              }));
            }
          }}
          className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${
            errors.jobType
              ? 'border-red-400 focus:border-red-500'
              : 'border-slate-300 focus:border-slate-500'
          }`}
        >
          <option value="">Select job type…</option>
          {JOB_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>

        {errors.jobType && (
          <p className="mt-1 text-xs text-red-600">
            {errors.jobType}
          </p>
        )}
      </div>

      {/* Skill Category */}
      <div>
        <label htmlFor="skill-category-name" className="mb-1 block text-sm font-medium text-[--ink]">
          Skill Category
        </label>

        <input
          id="skill-category-name"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);

            if (errors.name) {
              setErrors((prev) => ({
                ...prev,
                name: undefined,
              }));
            }
          }}
          placeholder="e.g. Mason, Carpenter, Electrician"
          className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${
            errors.name
              ? 'border-red-400 focus:border-red-500'
              : 'border-slate-300 focus:border-slate-500'
          }`}
        />

        {errors.name && (
          <p className="mt-1 text-xs text-red-600">
            {errors.name}
          </p>
        )}
      </div>

      {/* API Error */}
      {submitError && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2">
          <p className="text-sm text-red-600">
            Couldn&apos;t save the skill category.
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-end gap-3 border-t border-[--line] pt-4">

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
          {isSaving
            ? 'Saving...'
            : isEdit
              ? 'Save Changes'
              : 'Add Category'}
        </button>

      </div>
    </form>
  );
}