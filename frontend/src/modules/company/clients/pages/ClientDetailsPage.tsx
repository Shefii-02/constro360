import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Badge, Button, ErrorState, LoadingState, PageHeader } from '../../shared/components/ui';
import { useClientDetails } from '../hooks/useClientDetails';
import { useDeleteClientMutation, useGetClientOverviewQuery, useSetClientStatusMutation } from '../api/clientApi';
import { ClientBasicInfoTab } from '../components/tabs/ClientBasicInfoTab';
import { ClientContactsTab } from '../components/tabs/ClientContactsTab';
import {
  AddressesTab, BoqsTab, CommunicationTab, DocumentsTab, InvoicesTab, OpportunitiesTab, OverviewTab, ProjectsTab,
} from '../components/tabs/ClientRelatedTabs';
import { Tabs, type TabItem } from '../components/Tabs';
import { runWithToast } from '../../finance/components/shared';
import ConfirmModal from '../../shared/components/ConfirmModal';

const tone = { active: 'green', inactive: 'neutral', blacklisted: 'rust' } as const;

export function ClientDetailsPage() {
  const { clientId } = useParams();
  const id = Number(clientId);
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [logOpen, setLogOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { client, displayName, isLoading, error, canEditClient, canManageContacts, canDeleteClient } = useClientDetails(id);
  const { data: overview } = useGetClientOverviewQuery(id, { skip: !id });
  const [setStatus] = useSetClientStatusMutation();
  const [remove, removeState] = useDeleteClientMutation();

  if (isLoading) return <div className="p-6 lg:p-8"><LoadingState label="Loading client…" /></div>;
  if (error || !client) return <div className="p-6 lg:p-8"><ErrorState message="Couldn't load this client." /></div>;

  const k = overview?.kpis;
  const tabs: TabItem[] = [
    { key: 'overview', label: 'Overview', content: overview ? <OverviewTab o={overview} onTab={setTab} /> : <LoadingState /> },
    { key: 'basic', label: 'Basic Information', content: <ClientBasicInfoTab client={client} canEdit={canEditClient} /> },
    { key: 'contacts', label: 'Contacts', badge: client.contacts?.length ?? 0, content: <ClientContactsTab clientId={id} contacts={client.contacts ?? []} canManage={canManageContacts} /> },
    { key: 'addresses', label: 'Addresses', content: <AddressesTab clientId={id} billing={client.billing_address} canManage={canEditClient} /> },
    { key: 'documents', label: 'Documents', badge: k?.documents, content: <DocumentsTab clientId={id} canManage={canEditClient} /> },
    { key: 'communication', label: 'Communication', badge: k?.communications, content: <CommunicationTab clientId={id} canManage={canEditClient} openLog={logOpen} onCloseLog={() => setLogOpen(false)} /> },
    { key: 'opportunities', label: 'Opportunities & Proposals', badge: overview?.opportunities.length, content: overview ? <OpportunitiesTab o={overview} /> : <LoadingState /> },
    { key: 'boqs', label: 'BOQs & Estimates', badge: overview?.boqs.length, content: overview ? <BoqsTab o={overview} /> : <LoadingState /> },
    { key: 'projects', label: 'Projects', badge: k?.projects, content: overview ? <ProjectsTab o={overview} /> : <LoadingState /> },
    { key: 'invoices', label: 'Invoices & Payments', badge: overview?.invoices.length, content: overview ? <InvoicesTab o={overview} /> : <LoadingState /> },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-5 max-w-6xl">
      <div className="text-xs text-[--steel]"><Link to="/clients" className="hover:underline">Clients</Link> / {displayName}</div>
      <PageHeader
        title={<span className="flex items-center gap-3">{displayName}<Badge tone={tone[client.status]}>{client.status}</Badge></span>}
        subtitle={[client.client_code, client.company_name, client.type, client.industry].filter(Boolean).join(' · ')}
        action={canEditClient && (
          <div className="flex flex-wrap gap-2 justify-end">
            <Button variant="secondary" onClick={() => { setTab('communication'); setLogOpen(true); }}>Log call / note</Button>
            <Button variant="secondary" onClick={() => setTab('documents')}>Upload document</Button>
            {client.phone && <a href={`tel:${client.phone}`}><Button variant="secondary">Call</Button></a>}
            {client.email && <a href={`mailto:${client.email}`}><Button variant="secondary">Email</Button></a>}
            {client.status === 'active'
              ? <Button variant="secondary" onClick={() => runWithToast(() => setStatus({ id, status: 'inactive' }).unwrap(), 'Client deactivated')}>Deactivate</Button>
              : <Button variant="secondary" onClick={() => runWithToast(() => setStatus({ id, status: 'active' }).unwrap(), 'Client activated')}>Activate</Button>}
            {client.status !== 'blacklisted' && <Button variant="secondary" onClick={() => { if (confirm('Blacklist this client?')) runWithToast(() => setStatus({ id, status: 'blacklisted' }).unwrap(), 'Client blacklisted'); }}>Blacklist</Button>}
            {canDeleteClient && <Button variant="danger" onClick={() => setConfirmDelete(true)}>Delete</Button>}
          </div>
        )}
      />
      <Tabs tabs={tabs} activeKey={tab} onChange={setTab} />
      <ConfirmModal
        open={confirmDelete} title="Delete client?" confirmText="Delete" loading={removeState.isLoading}
        message="This is blocked while the client has open projects or unpaid invoices."
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => runWithToast(() => remove(id).unwrap(), 'Client deleted', () => navigate('/clients'))}
      />
    </div>
  );
}
