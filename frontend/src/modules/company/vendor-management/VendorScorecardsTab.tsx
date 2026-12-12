import React, { useState } from 'react';
import {
  useGetVendorScorecardsQuery,
  useCreateVendorScorecardMutation,
  useUpdateVendorScorecardMutation,
  useDeleteVendorScorecardMutation,
  useRestoreVendorScorecardMutation,
  type VendorScorecard,
} from './vendorScorecardApi';
import ConfirmDialog from './ConfirmDialog';

export default function VendorScorecardsTab({ vendorId }: { vendorId: number }) {
  const { data, isLoading, isError, refetch } = useGetVendorScorecardsQuery({ vendor_id: vendorId });

  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<VendorScorecard | null>(null);
  const [pendingDelete, setPendingDelete] = useState<VendorScorecard | null>(null);

  const [deleteScorecard, { isLoading: isDeleting }] = useDeleteVendorScorecardMutation();
  const [restoreScorecard, { isLoading: isRestoring, originalArgs: restoringId }] =
    useRestoreVendorScorecardMutation();

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;
    try {
      await deleteScorecard(pendingDelete.id).unwrap();
      setPendingDelete(null);
    } catch {
      // surface via app toast system
    }
  };

  const handleRestore = async (id: number) => {
    try {
      await restoreScorecard(id).unwrap();
    } catch {
      // surface via app toast system
    }
  };

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button
          onClick={() => setIsAdding(true)}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          + Add scorecard
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Period</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Delivery</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Quality</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Overall</th>
              <th className="px-4 py-3 text-right font-medium text-slate-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {isLoading && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Loading…
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-red-600">
                  Failed to load scorecards.{' '}
                  <button onClick={() => refetch()} className="underline">
                    Retry
                  </button>
                </td>
              </tr>
            )}
            {!isLoading && !isError && data?.data.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No scorecards yet.
                </td>
              </tr>
            )}
            {data?.data.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-900">{s.period}</td>
                <td className="px-4 py-3 text-slate-500">{s.delivery_score}</td>
                <td className="px-4 py-3 text-slate-500">{s.quality_score}</td>
                <td className="px-4 py-3 font-medium text-slate-700">{s.overall_rating}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-3 text-sm">
                    {s.deleted_at ? (
                      <button
                        onClick={() => handleRestore(s.id)}
                        disabled={isRestoring && restoringId === s.id}
                        className="text-emerald-600 hover:underline disabled:opacity-50"
                      >
                        {isRestoring && restoringId === s.id ? 'Restoring…' : 'Restore'}
                      </button>
                    ) : (
                      <>
                        <button onClick={() => setEditing(s)} className="text-blue-600 hover:underline">
                          Edit
                        </button>
                        <button onClick={() => setPendingDelete(s)} className="text-red-600 hover:underline">
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ScorecardFormModal
        open={isAdding}
        vendorId={vendorId}
        onClose={() => setIsAdding(false)}
        onSaved={() => setIsAdding(false)}
      />
      <ScorecardFormModal
        open={!!editing}
        vendorId={vendorId}
        scorecard={editing}
        onClose={() => setEditing(null)}
        onSaved={() => setEditing(null)}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete scorecard"
        message={
          <>
            Delete the <span className="font-medium text-slate-900">{pendingDelete?.period}</span>{' '}
            scorecard? This moves it to trash — it can be restored later.
          </>
        }
        confirmLabel="Delete"
        isBusy={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

function ScorecardFormModal({
  open,
  vendorId,
  scorecard,
  onSaved,
  onClose,
}: {
  open: boolean;
  vendorId: number;
  scorecard?: VendorScorecard | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const isEdit = !!scorecard;
  const [period, setPeriod] = useState('');
  const [deliveryScore, setDeliveryScore] = useState('');
  const [qualityScore, setQualityScore] = useState('');
  const [overallRating, setOverallRating] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [createScorecard, { isLoading: isCreating, error: createError }] =
    useCreateVendorScorecardMutation();
  const [updateScorecard, { isLoading: isUpdating, error: updateError }] =
    useUpdateVendorScorecardMutation();

  React.useEffect(() => {
    if (open) {
      setPeriod(scorecard?.period ?? '');
      setDeliveryScore(scorecard ? String(scorecard.delivery_score) : '');
      setQualityScore(scorecard ? String(scorecard.quality_score) : '');
      setOverallRating(scorecard ? String(scorecard.overall_rating) : '');
      setErrors({});
    }
  }, [open, scorecard]);

  if (!open) return null;

  const isSaving = isCreating || isUpdating;
  const submitError = createError || updateError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fieldErrors: Record<string, string> = {};
    if (!period.trim()) fieldErrors.period = 'Period is required.';
    if (deliveryScore === '' || Number.isNaN(Number(deliveryScore))) fieldErrors.deliveryScore = 'Enter a number.';
    if (qualityScore === '' || Number.isNaN(Number(qualityScore))) fieldErrors.qualityScore = 'Enter a number.';
    if (overallRating === '' || Number.isNaN(Number(overallRating))) fieldErrors.overallRating = 'Enter a number.';
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    const payload = {
      period: period.trim(),
      delivery_score: Number(deliveryScore),
      quality_score: Number(qualityScore),
      overall_rating: Number(overallRating),
    };

    try {
      if (isEdit && scorecard) {
        await updateScorecard({ id: scorecard.id, payload }).unwrap();
      } else {
        await createScorecard({ vendor_id: vendorId, ...payload }).unwrap();
      }
      onSaved();
    } catch {
      // submitError below renders the failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-slate-900">
          {isEdit ? 'Edit scorecard' : 'Add scorecard'}
        </h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Period <span className="font-normal text-slate-400">(e.g. 2026-Q2)</span>
            </span>
            <input
              type="text"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className={inputClass(!!errors.period)}
            />
            {errors.period && <span className="mt-1 block text-xs text-red-600">{errors.period}</span>}
          </label>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Delivery</span>
              <input
                type="number"
                step="0.1"
                value={deliveryScore}
                onChange={(e) => setDeliveryScore(e.target.value)}
                className={inputClass(!!errors.deliveryScore)}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Quality</span>
              <input
                type="number"
                step="0.1"
                value={qualityScore}
                onChange={(e) => setQualityScore(e.target.value)}
                className={inputClass(!!errors.qualityScore)}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Overall</span>
              <input
                type="number"
                step="0.1"
                value={overallRating}
                onChange={(e) => setOverallRating(e.target.value)}
                className={inputClass(!!errors.overallRating)}
              />
            </label>
          </div>

          {submitError && <p className="text-sm text-red-600">Couldn&apos;t save the scorecard.</p>}

          <div className="mt-2 flex justify-end gap-3">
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
              {isSaving ? 'Saving…' : isEdit ? 'Save changes' : 'Add scorecard'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function inputClass(hasError: boolean) {
  return `w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${
    hasError ? 'border-red-400 focus:border-red-500' : 'border-slate-300 focus:border-slate-500'
  }`;
}
