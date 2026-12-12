import React, { useState } from 'react';
import {
  useGetVendorAgreementsQuery,
  useCreateVendorAgreementMutation,
  useUpdateVendorAgreementMutation,
  useDeleteVendorAgreementMutation,
  useRestoreVendorAgreementMutation,
  type VendorAgreement,
} from './vendorAgreementApi';
import ConfirmDialog from '../ConfirmDialog';

export default function VendorAgreementsTab({ vendorId }: { vendorId: number }) {
  const { data, isLoading, isError, refetch } = useGetVendorAgreementsQuery({ vendor_id: vendorId });

  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<VendorAgreement | null>(null);
  const [pendingDelete, setPendingDelete] = useState<VendorAgreement | null>(null);

  const [deleteAgreement, { isLoading: isDeleting }] = useDeleteVendorAgreementMutation();
  const [restoreAgreement, { isLoading: isRestoring, originalArgs: restoringId }] =
    useRestoreVendorAgreementMutation();

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;
    try {
      await deleteAgreement(pendingDelete.id).unwrap();
      setPendingDelete(null);
    } catch {
      // surface via app toast system
    }
  };

  const handleRestore = async (id: number) => {
    try {
      await restoreAgreement(id).unwrap();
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
          + Add agreement
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Contract ID</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Start date</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">End date</th>
              <th className="px-4 py-3 text-right font-medium text-slate-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {isLoading && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  Loading…
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-red-600">
                  Failed to load agreements.{' '}
                  <button onClick={() => refetch()} className="underline">
                    Retry
                  </button>
                </td>
              </tr>
            )}
            {!isLoading && !isError && data?.data.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  No agreements yet.
                </td>
              </tr>
            )}
            {data?.data.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-900">{a.contract_id}</td>
                <td className="px-4 py-3 text-slate-500">{new Date(a.start_date).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-slate-500">
                  {a.end_date ? new Date(a.end_date).toLocaleDateString() : '—'}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-3 text-sm">
                    {a.deleted_at ? (
                      <button
                        onClick={() => handleRestore(a.id)}
                        disabled={isRestoring && restoringId === a.id}
                        className="text-emerald-600 hover:underline disabled:opacity-50"
                      >
                        {isRestoring && restoringId === a.id ? 'Restoring…' : 'Restore'}
                      </button>
                    ) : (
                      <>
                        <button onClick={() => setEditing(a)} className="text-blue-600 hover:underline">
                          Edit
                        </button>
                        <button onClick={() => setPendingDelete(a)} className="text-red-600 hover:underline">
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

      <AgreementFormModal
        open={isAdding}
        vendorId={vendorId}
        onClose={() => setIsAdding(false)}
        onSaved={() => setIsAdding(false)}
      />
      <AgreementFormModal
        open={!!editing}
        vendorId={vendorId}
        agreement={editing}
        onClose={() => setEditing(null)}
        onSaved={() => setEditing(null)}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete agreement"
        message={
          <>
            Delete agreement{' '}
            <span className="font-medium text-slate-900">{pendingDelete?.contract_id}</span>? This
            moves it to trash — it can be restored later.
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

function AgreementFormModal({
  open,
  vendorId,
  agreement,
  onSaved,
  onClose,
}: {
  open: boolean;
  vendorId: number;
  agreement?: VendorAgreement | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const isEdit = !!agreement;
  const [contractId, setContractId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [errors, setErrors] = useState<{ contractId?: string; startDate?: string }>({});

  const [createAgreement, { isLoading: isCreating, error: createError }] =
    useCreateVendorAgreementMutation();
  const [updateAgreement, { isLoading: isUpdating, error: updateError }] =
    useUpdateVendorAgreementMutation();

  React.useEffect(() => {
    if (open) {
      setContractId(agreement?.contract_id ?? '');
      setStartDate(agreement?.start_date?.slice(0, 10) ?? '');
      setEndDate(agreement?.end_date?.slice(0, 10) ?? '');
      setErrors({});
    }
  }, [open, agreement]);

  if (!open) return null;

  const isSaving = isCreating || isUpdating;
  const submitError = createError || updateError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fieldErrors: typeof errors = {};
    if (!contractId.trim()) fieldErrors.contractId = 'Contract ID is required.';
    if (!startDate) fieldErrors.startDate = 'Start date is required.';
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    try {
      if (isEdit && agreement) {
        await updateAgreement({
          id: agreement.id,
          payload: { contract_id: contractId.trim(), start_date: startDate, end_date: endDate || undefined },
        }).unwrap();
      } else {
        await createAgreement({
          vendor_id: vendorId,
          contract_id: contractId.trim(),
          start_date: startDate,
          end_date: endDate || undefined,
        }).unwrap();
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
          {isEdit ? 'Edit agreement' : 'Add agreement'}
        </h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Contract ID</span>
            <input
              type="text"
              value={contractId}
              onChange={(e) => setContractId(e.target.value)}
              className={inputClass(!!errors.contractId)}
            />
            {errors.contractId && <span className="mt-1 block text-xs text-red-600">{errors.contractId}</span>}
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Start date</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={inputClass(!!errors.startDate)}
              />
              {errors.startDate && <span className="mt-1 block text-xs text-red-600">{errors.startDate}</span>}
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">End date</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={inputClass(false)}
              />
            </label>
          </div>

          {submitError && <p className="text-sm text-red-600">Couldn&apos;t save the agreement.</p>}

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
              {isSaving ? 'Saving…' : isEdit ? 'Save changes' : 'Add agreement'}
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
