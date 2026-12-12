interface PlaceholderTabProps {
  feature: string;
  description?: string;
}

/**
 * Stand-in for tabs whose backend schema/endpoints weren't part of this pass
 * (Addresses, Documents, Communication History, Leads/Opportunities,
 * Projects). Swap each one out for a real tab once its API exists. Follow
 * the same shape as ClientContactsTab: an api slice with the relevant
 * queries/mutations, then a list + Drawer-based form here.
 */
export function PlaceholderTab({ feature, description }: PlaceholderTabProps) {
  return (
    <div className="border border-dashed border-[--line] rounded-lg px-6 py-10 text-center">
      <p className="text-[13.5px] font-medium text-[--ink]">{feature}</p>
      <p className="mt-1 text-[12.5px] text-[--steel] max-w-sm mx-auto">
        {description ?? `${feature} is not wired up yet. This tab is a placeholder until that endpoint exists.`}
      </p>
    </div>
  );
}
