interface PlaceholderTabProps {
  feature: string;
  description?: string;
}

/**
 * Stand-in for a detail-screen tab whose backend schema/endpoints don't
 * exist yet. Shared across modules (Client, Lead, ...) rather than
 * duplicated per-feature — swap a given tab out for a real one once its
 * API exists, following the same shape as the tabs that already work
 * (an api slice with the relevant queries/mutations, then a list +
 * Drawer-based form).
 */
export function PlaceholderTab({ feature, description }: PlaceholderTabProps) {
  return (
    <div className="border border-dashed border-[--line] rounded-lg px-6 py-10 text-center">
      <p className="text-[13.5px] font-medium text-[--ink]">{feature}</p>
      <p className="mt-1 text-[12.5px] text-[--steel] max-w-sm mx-auto">
        {description ?? `${feature} isn't wired up yet — this tab is a placeholder until that endpoint exists.`}
      </p>
    </div>
  );
}