import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

/**
 * Centralizes every CRM/Lead permission check the UI needs. Components
 * import this instead of calling useFeatureFlag() repeatedly with raw
 * strings, so the module+feature+permission codes exist in exactly one
 * place on the frontend (mirrors the backend route middleware params).
 */
export function useLeadPermissions() {
  return {
    canViewLeads: useFeatureFlag('CRM', 'CRM.LEAD_CREATION'),
    canCreateLead: useFeatureFlag('CRM', 'CRM.LEAD_CREATION'),
    canDeleteLead: useFeatureFlag('CRM', 'CRM.LEAD_CREATION'),
    canEditPipeline: useFeatureFlag('CRM', 'CRM.PIPELINE_TRACKING'),
    canSeeLeadSource: useFeatureFlag('CRM', 'CRM.LEAD_SOURCE_TRACKING'),
    canSeeCampaign: useFeatureFlag('CRM', 'CRM.CAMPAIGN_TRACKING'),
    canSeeLostReason: useFeatureFlag('CRM', 'CRM.LOST_LEAD_ANALYSIS'),
    canLogCall: useFeatureFlag('CRM', 'CRM.CALL_LOGGING'),
    canLogMeeting: useFeatureFlag('CRM', 'CRM.MEETING_MGMT'),
    canLogReminder: useFeatureFlag('CRM', 'CRM.REMINDER_NOTIFICATIONS'),
  };
}


// 'CRM.LEAD_CREATION.view'
// 'CRM.LEAD_CREATION.create'
// 'CRM.LEAD_CREATION.delete'
// 'CRM.PIPELINE_TRACKING.edit'
// 'CRM.LEAD_SOURCE_TRACKING.view'
// 'CRM.CAMPAIGN_TRACKING.view'
// 'CRM.LOST_LEAD_ANALYSIS.view'
// 'CRM.ACTIVITY.create'
// 'CRM.ACTIVITY.create'
// 'CRM.ACTIVITY.create'
