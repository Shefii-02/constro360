import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClientList } from '../components/ClientList';
import { ClientForm } from '../components/ClientForm';
import { useClientPermissions } from '../hooks/useClientPermissions';
import { Button, NotAvailableState, PageHeader } from '../../shared/components/ui';
import { Drawer } from '../../shared/components/ui/drawer';
import type { Client } from '../types/client.types';

/**
 * Top-level route component for /company/crm/clients.
 * Same "absent, not just visually disabled" principle as LeadsPage: no view
 * permission renders a clean not-available state instead of an empty table.
 */
export function ClientsPage() {
  const { canViewClients, canCreateClient } = useClientPermissions();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const navigate = useNavigate();

  if (!canViewClients) return <NotAvailableState feature="Client management" />;

  function handleCreated(_client: Client) {
    setShowForm(false);
    navigate(`/clients`);
  }

  return (
    <div className="p-6 lg:p-8 space-y-5 max-w-6xl">
      <PageHeader
        title="Clients"
        subtitle="Every client, their contacts, and everything tied to them in one place."
        action={
          canCreateClient && (
            <Button variant="primary" onClick={() => setShowForm(true)}>
              New Client
            </Button>
          )
        }
      />

      <ClientList onEdit={setEditing} />

      {canCreateClient && (
        <Drawer
          open={showForm}
          onClose={() => setShowForm(false)}
          title="New Client"
          description="Add a new client. You can fill in contacts, addresses, and documents afterward."
          widthClassName="w-full sm:w-[560px]"
        >
          <ClientForm onSaved={handleCreated} onCancel={() => setShowForm(false)} />
        </Drawer>
      )}

      <Drawer open={!!editing} onClose={() => setEditing(null)} title="Edit Client" widthClassName="w-full sm:w-[560px]">
        {editing && <ClientForm client={editing} onSaved={() => setEditing(null)} onCancel={() => setEditing(null)} />}
      </Drawer>
    </div>
  );
}
