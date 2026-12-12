import LabourerForm from './LabourerForm';
import LabourerView from './LabourerView';

export type LabourerDrawerMode =
  | {
      type: 'add';
    }
  | {
      type: 'view';
      id: number;
    }
  | {
      type: 'edit';
      id: number;
    }
  | null;

interface Props {
  mode: LabourerDrawerMode;
  onClose: () => void;
  onSaved: () => void;
  onEdit: (id: number) => void;
}

export default function LabourerDrawer({
  mode,
  onClose,
  onSaved,
  onEdit,
}: Props) {
  const open = !!mode;

  const title =
    !mode
      ? ''
      : mode.type === 'add'
        ? 'Add labourer'
        : mode.type === 'edit'
          ? 'Edit labourer'
          : 'Labourer details';

  return (
    <>
      {/* Overlay */}
      <div
        className={`fixed inset-0 z-40 bg-black/30 transition-opacity ${
          open
            ? 'opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        className={`fixed right-0 top-0 z-50 h-full w-full max-w-xl transform bg-white shadow-2xl transition-transform duration-300 ${
          open
            ? 'translate-x-0'
            : 'translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex h-full flex-col">

          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">

            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {title}
              </h2>

              {mode?.type === 'add' && (
                <p className="mt-0.5 text-xs text-slate-500">
                  Add labourer and assign skills
                </p>
              )}

              {mode?.type === 'edit' && (
                <p className="mt-0.5 text-xs text-slate-500">
                  Update labourer details and skills
                </p>
              )}

              {mode?.type === 'view' && (
                <p className="mt-0.5 text-xs text-slate-500">
                  Labourer information
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Close"
            >
              ✕
            </button>

          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5">

            {/* ADD */}
            {mode?.type === 'add' && (
              <LabourerForm
                onSaved={onSaved}
                onCancel={onClose}
              />
            )}

            {/* EDIT */}
            {mode?.type === 'edit' && (
              <LabourerForm
                labourerId={mode.id}
                onSaved={onSaved}
                onCancel={onClose}
              />
            )}

            {/* VIEW */}
            {mode?.type === 'view' && (
              <LabourerView
                labourerId={mode.id}
                onEdit={() =>
                  onEdit(mode.id)
                }
              />
            )}

          </div>

        </div>
      </aside>
    </>
  );
}