// No standalone page — AuditLogTimeline is meant to be embedded in other
// modules' detail views (same pattern as Module 11's ApprovalActionButtons).
// IntegrationsList is meant to live in a settings/admin screen this
// project doesn't scaffold a route for.
export { AuditLogTimeline } from './components/AuditLogTimeline';
export { IntegrationsList } from './components/IntegrationsList';
export { platformApi } from './api/platformApi';
export * from './types/platform.types';
export { usePlatformPermissions } from './hooks/usePlatformPermissions';
