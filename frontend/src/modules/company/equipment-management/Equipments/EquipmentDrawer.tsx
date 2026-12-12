import EquipmentForm from './EquipmentForm';
import EquipmentRateDrawer from './EquipmentRatesDrawer';
import EquipmentStatusDrawer from './EquipmentStatusDrawer';
import EquipmentView from './EquipmentView';


export type EquipmentDrawerMode =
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
  | {
      type: 'rates';
      id: number;
    }
  | {
      type: 'status';
      id: number;
    }
  | null;

interface Props {
  mode: EquipmentDrawerMode;

  onClose: () => void;

  onSaved: () => void;

  onEdit: (
    id: number
  ) => void;
}

export default function EquipmentDrawer({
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
        ? 'Add equipment'
        : mode.type === 'edit'
          ? 'Edit equipment'
          : mode.type === 'rates'
            ? 'Equipment rates'
            : mode.type === 'status'
              ? 'Change equipment status'
              : 'Equipment details';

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
      />

      {/* Drawer */}

      <aside
        className={`fixed right-0 top-0 z-50 h-full w-full max-w-xl transform bg-white shadow-2xl transition-transform ${
          open
            ? 'translate-x-0'
            : 'translate-x-full'
        }`}
      >

        <div className="flex h-full flex-col">

          {/* Header */}

          <div className="flex items-center justify-between border-b px-5 py-4">

            <div>

              <h2 className="text-lg font-semibold text-slate-900">
                {title}
              </h2>

              {mode?.type === 'add' && (
                <p className="mt-0.5 text-xs text-slate-500">
                  Add machinery or equipment.
                </p>
              )}

              {mode?.type === 'edit' && (
                <p className="mt-0.5 text-xs text-slate-500">
                  Update equipment details.
                </p>
              )}

              {mode?.type === 'view' && (
                <p className="mt-0.5 text-xs text-slate-500">
                  Equipment information.
                </p>
              )}

              {mode?.type === 'rates' && (
                <p className="mt-0.5 text-xs text-slate-500">
                  View existing rates or add a new
                  effective rate.
                </p>
              )}

              {mode?.type === 'status' && (
                <p className="mt-0.5 text-xs text-slate-500">
                  Change the current equipment status.
                </p>
              )}

            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              ✕
            </button>

          </div>

          {/* Body */}

          <div className="flex-1 overflow-y-auto p-5">

            {mode?.type === 'add' && (
              <EquipmentForm
                onSaved={onSaved}
                onCancel={onClose}
              />
            )}

            {mode?.type === 'edit' && (
              <EquipmentForm
                equipmentId={mode.id}
                onSaved={onSaved}
                onCancel={onClose}
              />
            )}

            {mode?.type === 'view' && (
              <EquipmentView
                equipmentId={mode.id}
                onEdit={() =>
                  onEdit(mode.id)
                }
              />
            )}

            {mode?.type === 'rates' && (
              <EquipmentRateDrawer
                equipmentId={mode.id}
                onSaved={onSaved}
              />
            )}

            {mode?.type === 'status' && (
              <EquipmentStatusDrawer
                equipmentId={mode.id}
                onSaved={onSaved}
              />
            )}

          </div>

        </div>

      </aside>
    </>
  );
}