import { useState } from 'react';
import { Drawer } from '../../shared/components/ui/drawer';
import { Button } from '../../shared/components/ui';
import { CampaignList } from '../components/Campaignlist';
import { CampaignForm } from '../components/Campaignform';
import type { Campaign } from '../types/lead.types';

interface CampaignManagerDrawerProps {
  open: boolean;
  onClose: () => void;
}

type View = { mode: 'list' } | { mode: 'create' } | { mode: 'edit'; campaign: Campaign };

export function CampaignManagerDrawer({ open, onClose }: CampaignManagerDrawerProps) {
  const [view, setView] = useState<View>({ mode: 'list' });

  function handleClose() {
    onClose();
    setTimeout(() => setView({ mode: 'list' }), 200);
  }

  return (
    <Drawer open={open} onClose={handleClose} title="Campaigns" description="Manage the marketing campaigns leads can be tagged with.">
      {view.mode === 'list' ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button variant="primary" onClick={() => setView({ mode: 'create' })}>
              Add campaign
            </Button>
          </div>
          <CampaignList onEdit={(campaign) => setView({ mode: 'edit', campaign })} />
        </div>
      ) : (
        <CampaignForm
          campaign={view.mode === 'edit' ? view.campaign : undefined}
          onSaved={() => setView({ mode: 'list' })}
          onCancel={() => setView({ mode: 'list' })}
        />
      )}
    </Drawer>
  );
}