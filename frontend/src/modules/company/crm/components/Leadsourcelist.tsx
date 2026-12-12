import { useDeleteLeadSourceMutation, useListLeadSourcesQuery } from '../api/leadApi';
// ASSUMPTION: confirm 'green' / 'steel' are valid Badge tone values in your ui kit
// (only 'rust' and 'navy' were seen in the files shared) — swap otherwise.
import { Badge, EmptyState, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import type { LeadSource } from '../types/lead.types';

interface LeadSourceListProps {
  onEdit: (source: LeadSource) => void;
}

export function LeadSourceList({ onEdit }: LeadSourceListProps) {
  const { data, isLoading } = useListLeadSourcesQuery({ page: 1, per_page: 50 });
  const [deleteSource] = useDeleteLeadSourceMutation();

  async function handleDelete(source: LeadSource) {
    const confirmed = window.confirm(`Delete source "${source.name}"? Leads already using it keep their existing value.`);
    if (confirmed) await deleteSource(source.id).unwrap();
  }

  if (isLoading) return <div className="p-4 text-sm text-[--steel]">Loading sources…</div>;
  if (!data?.data.length) return <EmptyState title="No lead sources yet." />;

  return (
    <Table>
      <Thead>
        <Tr className="text-left border-b border-[--line] bg-[--paper]">
          <Th className="py-2.5 pr-4 text-[13px] text-[--ink]">Name</Th>
          <Th className="py-2.5 pr-4 text-[13px] text-[--ink]">Leads</Th>
          <Th className="py-2.5 pr-4 text-[13px] text-[--ink]">Status</Th>
          <Th className="py-2.5 pr-4 text-[13px] text-[--ink]" />
        </Tr>
      </Thead>
      <Tbody>
        {data.data.map((source) => (
          <Tr key={source.id} className="border-b border-[--line]">
            <Td className="py-2.5 pr-4 text-[13px] text-[--ink]">{source.name}</Td>
            <Td className="py-2.5 pr-4 text-[13px] text-[--steel]">{source.leads_count ?? '—'}</Td>
            <Td className="py-2.5 pr-4 text-[13px]">
              <Badge tone={source.is_active ? 'navy' : 'rust'}>{source.is_active ? 'Active' : 'Inactive'}</Badge>
            </Td>
            <Td className="py-2.5 pr-4 text-[13px] text-right space-x-3">
              <button onClick={() => onEdit(source)} className="text-[--navy] hover:underline">
                Edit
              </button>
              <button onClick={() => handleDelete(source)} className="text-[--rust] hover:underline">
                Delete
              </button>
            </Td>
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
}