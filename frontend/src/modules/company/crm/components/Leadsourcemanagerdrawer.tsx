import { useState } from 'react';
import { Drawer } from '../../shared/components/ui/drawer';
import { Button } from '../../shared/components/ui';
import { LeadSourceList } from './Leadsourcelist';
import { LeadSourceForm } from './Leadsourceform';
import type { LeadSource } from '../types/lead.types';

interface LeadSourceManagerDrawerProps {
  open: boolean;
  onClose: () => void;
}

type View = { mode: 'list' } | { mode: 'create' } | { mode: 'edit'; source: LeadSource };

export function LeadSourceManagerDrawer({ open, onClose }: LeadSourceManagerDrawerProps) {
  const [view, setView] = useState<View>({ mode: 'list' });

  function handleClose() {
    onClose();
    // Reset after the close transition so the drawer doesn't flash the form on reopen.
    setTimeout(() => setView({ mode: 'list' }), 200);
  }

  return (
    <Drawer open={open} onClose={handleClose} title="Lead Sources" description="Manage where inbound leads are coming from.">
      {view.mode === 'list' ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button variant="primary" onClick={() => setView({ mode: 'create' })}>
              Add source
            </Button>
          </div>
          <LeadSourceList onEdit={(source) => setView({ mode: 'edit', source })} />
        </div>
      ) : (
        <LeadSourceForm
          source={view.mode === 'edit' ? view.source : undefined}
          onSaved={() => setView({ mode: 'list' })}
          onCancel={() => setView({ mode: 'list' })}
        />
      )}
    </Drawer>
  );
}