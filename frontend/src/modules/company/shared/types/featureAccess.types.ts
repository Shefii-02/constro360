/**
 * Mirrors the backend FeatureAccessService contract. The API exposes
 * GET /api/company/meta/feature-flags returning this shape once at login/
 * app-load, and every module reads from the Redux slice below instead of
 * re-fetching per component.
 */
export interface FeatureFlags {
  modules: Record<string, boolean>;   // e.g. { CRM: true, PROCUREMENT: false }
  features: Record<string, boolean>;  // e.g. { 'CRM.CAMPAIGN_TRACKING': false }
  permissions: string[];              // e.g. ['CRM.LEAD_CREATION.view', ...]
}
