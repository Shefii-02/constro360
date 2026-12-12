import { Badge, Table, Td, Th, Tr } from '../../shared/components/ui';
import { Drawer } from '../../shared/components/ui/drawer';
import { EmptyState } from '../../shared/components/ui';
import type { ImportLeadsResponse } from '../types/lead.types';

interface LeadImportResultDrawerProps {
  open: boolean;
  onClose: () => void;
  result: ImportLeadsResponse | null;
}

export function LeadImportResultDrawer({ open, onClose, result }: LeadImportResultDrawerProps) {
  if (!result) return null;
  const total = result.imported + result.failed;

  return (
    <Drawer open={open} onClose={onClose} title="Import Results">
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-[--paper] rounded-lg p-3 text-center">
          <div className="font-display text-xl font-bold text-[--ink]">{total}</div>
          <div className="text-[11px] text-[--steel] mt-0.5">Total rows</div>
        </div>
        <div className="bg-[--green-bg] rounded-lg p-3 text-center">
          <div className="font-display text-xl font-bold text-[--green]">{result.imported}</div>
          <div className="text-[11px] text-[--steel] mt-0.5">Imported</div>
        </div>
        <div className="bg-[--rust-bg] rounded-lg p-3 text-center">
          <div className="font-display text-xl font-bold text-[--rust]">{result.failed}</div>
          <div className="text-[11px] text-[--steel] mt-0.5">Failed</div>
        </div>
      </div>

      {result.errors.length > 0 && (
        <div className="mb-6">
          <p className="text-xs font-semibold text-[--steel] uppercase tracking-wide mb-2">Failed rows</p>
          <div className="space-y-2">
            {result.errors.map((e, i) => (
              <div key={i} className="border border-[--line] rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Badge tone="rust">Row {e.row}</Badge>
                </div>
                <p className="text-[12.5px] text-[--ink]">{e.reason}</p>
                {e.data && (
                  <p className="text-[11px] text-[--steel] mt-1 font-mono truncate">
                    {Object.entries(e.data).map(([k, v]) => `${k}: ${v}`).join('  ·  ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="text-xs font-semibold text-[--steel] uppercase tracking-wide mb-2">Leads created</p>
        {result.leads.length === 0 ? (
          <EmptyState title="No leads were created." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Lead Code</Th>
                <Th>Name</Th>
                <Th>Phone</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {result.leads.map((lead) => (
                <Tr key={lead.id}>
                  <Td>{lead.lead_code}</Td>
                  <Td>{lead.name}</Td>
                  <Td>{lead.phone}</Td>
                  <Td><Badge tone="navy">{lead.status.replace('_', ' ')}</Badge></Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>
    </Drawer>
  );
}