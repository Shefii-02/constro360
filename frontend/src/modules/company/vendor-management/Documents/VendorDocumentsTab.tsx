import React, { useState } from 'react';
import {
  useGetVendorDocumentsQuery,
  useCreateVendorDocumentMutation,
  useUpdateVendorDocumentMutation,
  useVerifyVendorDocumentMutation,
  useDeleteVendorDocumentMutation,
  useRestoreVendorDocumentMutation,
  type VendorDocument,
} from './vendorDocumentApi';
import ConfirmDialog from '../ConfirmDialog';

export default function VendorDocumentsTab({ vendorId }: { vendorId: number }) {
  const { data, isLoading, isError, refetch } = useGetVendorDocumentsQuery({ vendor_id: vendorId });

  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<VendorDocument | null>(null);
  const [pendingDelete, setPendingDelete] = useState<VendorDocument | null>(null);

  const [deleteDocument, { isLoading: isDeleting }] = useDeleteVendorDocumentMutation();
  const [restoreDocument, { isLoading: isRestoring, originalArgs: restoringId }] =
    useRestoreVendorDocumentMutation();
  const [verifyDocument, { isLoading: isVerifying, originalArgs: verifyingArgs }] =
    useVerifyVendorDocumentMutation();

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;
    try {
      await deleteDocument(pendingDelete.id).unwrap();
      setPendingDelete(null);
    } catch {
      // surface via app toast system
    }
  };

  const handleRestore = async (id: number) => {
    try {
      await restoreDocument(id).unwrap();
    } catch {
      // surface via app toast system
    }
  };

  const handleVerify = async (id: number) => {
    // Swap this for the signed-in user's name/id from your auth state
    try {
      await verifyDocument({ id, verified_by: 'current_user' }).unwrap();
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
          + Add document
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Type</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">File</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Verified</th>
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
                  Failed to load documents.{' '}
                  <button onClick={() => refetch()} className="underline">
                    Retry
                  </button>
                </td>
              </tr>
            )}
            {!isLoading && !isError && data?.data.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  No documents uploaded yet.
                </td>
              </tr>
            )}
            {data?.data.map((doc) => (
              <tr key={doc.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-900">{doc.doc_type}</td>
                <td className="px-4 py-3">
                  <a
                    href={doc.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    View file
                  </a>
                </td>
                <td className="px-4 py-3">
                  {doc.verified ? (
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                      Verified{doc.verified_by ? ` · ${doc.verified_by}` : ''}
                    </span>
                  ) : (
                    <button
                      onClick={() => handleVerify(doc.id)}
                      disabled={isVerifying && verifyingArgs?.id === doc.id}
                      className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-200 disabled:opacity-50"
                    >
                      {isVerifying && verifyingArgs?.id === doc.id ? 'Verifying…' : 'Mark verified'}
                    </button>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-3 text-sm">
                    {doc.deleted_at ? (
                      <button
                        onClick={() => handleRestore(doc.id)}
                        disabled={isRestoring && restoringId === doc.id}
                        className="text-emerald-600 hover:underline disabled:opacity-50"
                      >
                        {isRestoring && restoringId === doc.id ? 'Restoring…' : 'Restore'}
                      </button>
                    ) : (
                      <>
                        <button onClick={() => setEditing(doc)} className="text-blue-600 hover:underline">
                          Edit
                        </button>
                        <button onClick={() => setPendingDelete(doc)} className="text-red-600 hover:underline">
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

      <DocumentFormModal
        open={isAdding}
        vendorId={vendorId}
        onClose={() => setIsAdding(false)}
        onSaved={() => setIsAdding(false)}
      />
      <DocumentFormModal
        open={!!editing}
        vendorId={vendorId}
        doc={editing}
        onClose={() => setEditing(null)}
        onSaved={() => setEditing(null)}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete document"
        message={
          <>
            Delete <span className="font-medium text-slate-900">{pendingDelete?.doc_type}</span>?
            This moves it to trash — it can be restored later.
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

function DocumentFormModal({
  open,
  vendorId,
  doc,
  onSaved,
  onClose,
}: {
  open: boolean;
  vendorId: number;
  doc?: VendorDocument | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const isEdit = !!doc;
  const [docType, setDocType] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [errors, setErrors] = useState<{ docType?: string; fileUrl?: string }>({});

  const [createDocument, { isLoading: isCreating, error: createError }] =
    useCreateVendorDocumentMutation();
  const [updateDocument, { isLoading: isUpdating, error: updateError }] =
    useUpdateVendorDocumentMutation();

  React.useEffect(() => {
    if (open) {
      setDocType(doc?.doc_type ?? '');
      setFileUrl(doc?.file_url ?? '');
      setErrors({});
    }
  }, [open, doc]);

  if (!open) return null;

  const isSaving = isCreating || isUpdating;
  const submitError = createError || updateError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fieldErrors: typeof errors = {};
    if (!docType.trim()) fieldErrors.docType = 'Document type is required.';
    if (!fileUrl.trim()) fieldErrors.fileUrl = 'File URL is required.';
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    try {
      if (isEdit && doc) {
        await updateDocument({
          id: doc.id,
          payload: { doc_type: docType.trim(), file_url: fileUrl.trim() },
        }).unwrap();
      } else {
        await createDocument({ vendor_id: vendorId, doc_type: docType.trim(), file_url: fileUrl.trim() }).unwrap();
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
          {isEdit ? 'Edit document' : 'Add document'}
        </h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Document type</span>
            <input
              type="text"
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              placeholder="e.g. GST certificate, PAN, insurance"
              className={inputClass(!!errors.docType)}
            />
            {errors.docType && <span className="mt-1 block text-xs text-red-600">{errors.docType}</span>}
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              File URL <span className="font-normal text-slate-400">(upload elsewhere, paste link here)</span>
            </span>
            <input
              type="text"
              value={fileUrl}
              onChange={(e) => setFileUrl(e.target.value)}
              className={inputClass(!!errors.fileUrl)}
            />
            {errors.fileUrl && <span className="mt-1 block text-xs text-red-600">{errors.fileUrl}</span>}
          </label>

          {submitError && <p className="text-sm text-red-600">Couldn&apos;t save the document.</p>}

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
              {isSaving ? 'Saving…' : isEdit ? 'Save changes' : 'Add document'}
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
