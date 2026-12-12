// Moved to shared/components/ui/PlaceholderTab.tsx so the Leads module's
// details tabs (Estimates, Documents/Attachments) can reuse the same
// component instead of duplicating it. Re-exported here so nothing that
// already imports from this path breaks.
export { PlaceholderTab } from '../../shared/components/ui/PlaceholderTab';