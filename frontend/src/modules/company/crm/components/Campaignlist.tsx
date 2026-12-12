import { useDeleteCampaignMutation, useListCampaignsQuery } from '../api/leadApi';
import { Badge, EmptyState, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import type { Campaign } from '../types/lead.types';

interface CampaignListProps {
  onEdit: (campaign: Campaign) => void;
}

// ASSUMPTION: confirm 'green' / 'rust' are valid Badge tone values (only 'rust'/'navy' were seen in the shared files).
const STATUS_TONE: Record<string, 'green' | 'rust' | 'navy'> = {
  active: 'green',
  completed: 'rust',
  planned: 'navy',
};

export function CampaignList({ onEdit }: CampaignListProps) {
  const { data, isLoading } = useListCampaignsQuery({ page: 1, per_page: 50 });
  const [deleteCampaign] = useDeleteCampaignMutation();

  async function handleDelete(campaign: Campaign) {
    const confirmed = window.confirm(`Delete campaign "${campaign.name}"? Leads already tagged with it keep their existing value.`);
    if (confirmed) await deleteCampaign(campaign.id).unwrap();
  }

  if (isLoading) return <div className="p-4 text-sm text-[--steel]">Loading campaigns…</div>;
  if (!data?.data.length) return <EmptyState title="No campaigns yet." />;

  return (
    <Table>
      <Thead>
        <Tr className="text-left border-b border-[--line] bg-[--paper]">
          <Th className="py-2.5 pr-4 text-[13px] text-[--ink]">Name</Th>
          <Th className="py-2.5 pr-4 text-[13px] text-[--ink]">Channel</Th>
          <Th className="py-2.5 pr-4 text-[13px] text-[--ink]">Dates</Th>
          <Th className="py-2.5 pr-4 text-[13px] text-[--ink]">Leads</Th>
          <Th className="py-2.5 pr-4 text-[13px] text-[--ink]">Status</Th>
          <Th className="py-2.5 pr-4 text-[13px] text-[--ink]" />
        </Tr>
      </Thead>
      <Tbody>
        {data.data.map((campaign) => (
          <Tr key={campaign.id} className="border-b border-[--line]">
            <Td className="py-2.5 pr-4 text-[13px] text-[--ink]">{campaign.name}</Td>
            <Td className="py-2.5 pr-4 text-[13px] text-[--steel] capitalize">{campaign.channel?.replace('_', ' ') ?? '—'}</Td>
            <Td className="py-2.5 pr-4 text-[13px] text-[--steel]">
              {campaign.start_date ?? '—'}
              {campaign.end_date ? ` – ${campaign.end_date}` : ''}
            </Td>
            <Td className="py-2.5 pr-4 text-[13px] text-[--steel]">{campaign.leads_count ?? '—'}</Td>
            <Td className="py-2.5 pr-4 text-[13px]">
              <Badge tone={STATUS_TONE[campaign.status] ?? 'steel'}>{campaign.status}</Badge>
            </Td>
            <Td className="py-2.5 pr-4 text-[13px] text-right space-x-3">
              <button onClick={() => onEdit(campaign)} className="text-[--navy] hover:underline">
                Edit
              </button>
              <button onClick={() => handleDelete(campaign)} className="text-[--rust] hover:underline">
                Delete
              </button>
            </Td>
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
}