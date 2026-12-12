// Barrel export — other modules/pages import CRM pieces only through this file.
export { LeadsPage } from './pages/LeadsPage';
export { LeadDetailsPage } from './pages/Leaddetailspage';
export { LeadList } from './components/LeadList';
export { LeadForm } from './components/LeadForm';
export { LeadPipeline } from './components/Leadpipeline';
export { LeadActivityForm } from './components/Leadactivityform';
export { LeadActivityTimeline } from './components/Leadactivitytimeline';
export { LeadAssignStaffDrawer } from './components/LeadAssignStaffDrawer';
export { OpportunityForm } from './components/Opportunityform';
export { LeadOpportunitySection } from './components/Leadopportunitysection';
export { LeadBoqEstimateSection } from './components/Leadboqestimatesection';
export { LeadFollowUpSection } from './components/Leadfollowupsection';
export { LeadFollowUpForm } from './components/leadFollowUpForm';
export { LeadSiteVisitSection } from './components/Leadsitevisitsection';
export { LeadSiteVisitForm } from './components/Leadsitevisitform';
export { LeadQuickActivityDrawer } from './components/LeadQuickActivityDrawer';
export { LeadSourceForm } from './components/Leadsourceform';
export { LeadSourceList } from './components/Leadsourcelist';
export { LeadSourceManagerDrawer } from './components/Leadsourcemanagerdrawer';
export { CampaignForm } from './components/Campaignform';
export { CampaignList } from './components/Campaignlist';
export { CampaignManagerDrawer } from './pages/Campaignmanagerdrawer';
export { leadApi } from './api/leadApi';
export { siteVisitApi } from './api/siteVisitApi';
export { leadFollowUpApi } from './api/leadFollowUpApi';
export { default as leadUiReducer } from './store/leadUiSlice';
export * from './types/lead.types';
export type {
  SiteVisit,
  CreateSiteVisitPayload,
  UpdateSiteVisitPayload,
  SiteVisitFilters,
} from './api/siteVisitApi';
export type {
  LeadFollowUp,
  LeadFollowUpType,
  LeadFollowUpStatus,
  CreateLeadFollowUpPayload,
  UpdateLeadFollowUpPayload,
  LeadFollowUpFilters,
} from './api/leadFollowUpApi';
export { useLeadPermissions } from './hooks/useLeadPermissions';