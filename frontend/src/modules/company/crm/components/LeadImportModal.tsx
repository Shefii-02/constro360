import { useRef, useState } from 'react';
import { useImportLeadsMutation } from '../api/leadApi';
// Note: don't strongly type the onImported callback here to avoid
// cross-module type incompatibilities between generated API types.
import { Modal } from '../../shared/components/ui/modal';
import { Button, Field } from '../../shared/components/ui';

const INSTRUCTIONS = [
    'Download the sample file and keep the header row exactly as-is.',
    'One lead per row. Name and Phone are required for every row.',
    'Status must be one of: new, contacted, qualified, proposal_sent, won, lost.',
    'Leave Source / Campaign columns blank if those features are not enabled for your account.',
    'Max file size 5MB. Supported formats: .csv, .xlsx.',
];

interface LeadImportModalProps {
    open: boolean;
    onClose: () => void;
    onImported: (result: any) => void;
}

export function LeadImportModal({ open, onClose, onImported }: LeadImportModalProps) {
    const [importLeads, { isLoading }] = useImportLeadsMutation();
    const [file, setFile] = useState<File | null>(null);
    const [error, setError] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const reset = () => {
        setFile(null);
        setError(null);
        if (inputRef.current) inputRef.current.value = '';
    };

    const handleClose = () => {
        reset();
        onClose();
    };

    const handleSubmit = async () => {
        if (!file) {
            setError('Choose a file first.');
            return;
        }
        setError(null);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const result = await importLeads(formData).unwrap();
            reset();
            onClose();
            onImported(result);
        } catch (err: any) {
            setError(err?.data?.message ?? 'Import failed. Check the file and try again.');
        }
    };

    return (
        <Modal open={open} onClose={handleClose} title="Import Leads">
            <div className="space-y-4">
                <div>
                    {/* ASSUMPTION: static sample file — swap for a real backend-served template if one exists. */}
                    <a
                        href="/samples/leads-import-sample.csv"
                        download
                        className="text-sm text-[--navy] font-medium hover:underline"
                    >
                        ↓ Download sample file
                    </a>
                </div>

                <div className="bg-[--paper] rounded-lg p-3">
                    <p className="text-xs font-semibold text-[--steel] uppercase tracking-wide mb-2">Before you upload</p>
                    <ul className="space-y-1">
                        {INSTRUCTIONS.map((line, i) => (
                            <li key={i} className="text-[12.5px] text-[--ink] flex gap-1.5">
                                <span className="text-[--steel]">•</span>
                                {line}
                            </li>
                        ))}
                    </ul>
                </div>

                <Field label="File" htmlFor="lead-import-file">
                    <input
                        ref={inputRef}
                        id="lead-import-file"
                        type="file"
                        accept=".csv,.xlsx"
                        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                        className="w-full text-sm border border-[--line] rounded-lg px-3 py-2 file:mr-3 file:px-3 file:py-1.5 file:rounded-md file:border-0 file:bg-[--paper] file:text-[--ink] file:text-xs file:font-medium"
                    />
                </Field>

                {error && <p className="text-xs text-[--rust]">{error}</p>}

                <div className="flex justify-end gap-2 pt-2">
                    <Button variant="secondary" onClick={handleClose} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button variant="primary" onClick={handleSubmit} disabled={isLoading || !file}>
                        {isLoading ? 'Uploading…' : 'Submit'}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}