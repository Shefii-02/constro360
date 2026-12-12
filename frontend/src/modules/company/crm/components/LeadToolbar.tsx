import { useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../../../store';
import { useLazyExportLeadsQuery } from '../api/leadApi';
import { getTabOverrides } from '../constants/leadTabs';
import { useLeadPermissions } from '../hooks/useLeadPermissions';
import { LeadImportModal } from './LeadImportModal';
import { LeadImportResultDrawer } from './LeadImportResultDrawer';
import { LeadSourceManagerDrawer } from './Leadsourcemanagerdrawer';
import { CampaignManagerDrawer } from '../pages/Campaignmanagerdrawer';
import type { ImportLeadsResponse } from '../types/lead.types';
import { Button } from '../../shared/components/ui';

import { isoDate } from '../../shared/utils/format';
export function LeadToolbar() {
    const activeTab = useSelector((s: RootState) => s.leadUi.activeTab);
    const filters = useSelector((s: RootState) => s.leadUi.filters);
    const { canSeeLeadSource, canSeeCampaign } = useLeadPermissions();

    const [triggerExport, { isFetching: isExporting }] = useLazyExportLeadsQuery();
    const [isImportOpen, setIsImportOpen] = useState(false);
    // NOTE: previously all three buttons below (Lead Sources, Campaigns, Import)
    // called setIsImportOpen(true) — a copy-paste bug that made "Lead Sources"
    // and "Campaigns" both open the CSV import modal instead of their own
    // management screens. Split into separate state per drawer.
    const [isSourcesOpen, setIsSourcesOpen] = useState(false);
    const [isCampaignsOpen, setIsCampaignsOpen] = useState(false);
    const [importResult, setImportResult] = useState<ImportLeadsResponse | null>(null);

    const handleExport = async () => {
        const queryParams = { ...filters, ...getTabOverrides(activeTab) };
        const blob = await triggerExport(queryParams).unwrap();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `leads-${activeTab}-${isoDate()}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    };

    return (
        <>
            <div className="flex items-center gap-2">
                {canSeeLeadSource && (
                    <Button variant="secondary" onClick={() => setIsSourcesOpen(true)}>
                        Lead Sources
                    </Button>
                )}
                {canSeeCampaign && (
                    <Button variant="secondary" onClick={() => setIsCampaignsOpen(true)}>
                        Campaigns
                    </Button>
                )}
                <Button variant="secondary" onClick={handleExport} disabled={isExporting}>
                    {isExporting ? 'Exporting…' : 'Export'}
                </Button>
                <Button variant="secondary" onClick={() => setIsImportOpen(true)}>
                    Import
                </Button>
            </div>

            <LeadImportModal
                open={isImportOpen}
                onClose={() => setIsImportOpen(false)}
                onImported={(result) => setImportResult(result)}
            />

            <LeadImportResultDrawer
                open={importResult !== null}
                onClose={() => setImportResult(null)}
                result={importResult}
            />

            <LeadSourceManagerDrawer open={isSourcesOpen} onClose={() => setIsSourcesOpen(false)} />
            <CampaignManagerDrawer open={isCampaignsOpen} onClose={() => setIsCampaignsOpen(false)} />
        </>
    );
}