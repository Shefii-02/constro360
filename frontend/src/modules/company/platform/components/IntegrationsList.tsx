import { useDisconnectIntegrationMutation } from '../api/platformApi';
import { usePlatformPermissions } from '../hooks/usePlatformPermissions';
import type { Integration } from '../types/platform.types';

const LABELS: Record<string, string> = {
  whatsapp: 'WhatsApp',
  email: 'Email',
  api: 'API',
  tally: 'Tally',
};

export function IntegrationsList({ integrations }: { integrations: Integration[] }) {
  const { canManageIntegrations } = usePlatformPermissions();
  const [disconnect, { isLoading }] = useDisconnectIntegrationMutation();

  return (
    <ul className="space-y-2">
      {integrations.map((integ) => (
        <li key={integ.id} className="border border-[--line] rounded-lg p-3 flex items-center justify-between bg-white">
          <div>
            <span className="font-medium text-sm">{LABELS[integ.type] ?? integ.type}</span>
            <span className={`ml-2 text-xs ${integ.status === 'connected' ? 'text-[--green]' : 'text-[--steel-light]'}`}>
              {integ.status}
            </span>
          </div>
          {canManageIntegrations && integ.status === 'connected' && (
            <button disabled={isLoading} onClick={() => disconnect(integ.id)} className="text-xs text-[--rust]">
              Disconnect
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
