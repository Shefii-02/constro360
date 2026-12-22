import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  AuditResultRow,
  AuditType,
  ComplianceReport,
  PaginatedResponse,
  PpeCheck,
  ReportIncidentPayload,
  SafetyAudit,
  SafetyCertification,
  SafetyChecklist,
  SafetyIncident,
  SafetyTraining,
} from '../types/safety.types';

type ProjectFilter = { project_id?: number } | void;

export const safetyApi = createApi({
  reducerPath: 'safetyApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/safety`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      headers.set('Accept', 'application/json');
      return headers;
    },
  }),
  tagTypes: ['Checklist', 'Audit', 'Incident', 'Ppe', 'Training', 'Certification', 'Report'],
  endpoints: (builder) => ({
    // ---- checklists & audits
    getChecklists: builder.query<{ data: SafetyChecklist[] }, void>({
      query: () => '/checklists',
      providesTags: ['Checklist'],
    }),
    createChecklist: builder.mutation<{ data: SafetyChecklist }, Pick<SafetyChecklist, 'name' | 'category' | 'items'>>({
      query: (body) => ({ url: '/checklists', method: 'POST', body }),
      invalidatesTags: ['Checklist'],
    }),
    getAudits: builder.query<PaginatedResponse<SafetyAudit>, ProjectFilter>({
      query: (params) => ({ url: '/audits', params: params ?? {} }),
      providesTags: ['Audit'],
    }),
    getAudit: builder.query<{ data: SafetyAudit }, number>({
      query: (id) => `/audits/${id}`,
      providesTags: ['Audit'],
    }),
    scheduleAudit: builder.mutation<
      { data: SafetyAudit },
      { project_id: number; safety_checklist_id?: number; type: AuditType; audit_date: string }
    >({
      query: (body) => ({ url: '/audits', method: 'POST', body }),
      invalidatesTags: ['Audit'],
    }),
    completeAudit: builder.mutation<{ data: SafetyAudit }, { id: number; results: AuditResultRow[]; remarks?: string }>({
      query: ({ id, ...body }) => ({ url: `/audits/${id}/complete`, method: 'PATCH', body }),
      // A failed item raises an incident, so incidents and the report refresh too.
      invalidatesTags: ['Audit', 'Incident', 'Report'],
    }),

    // ---- incidents
    getIncidents: builder.query<PaginatedResponse<SafetyIncident>, { project_id?: number; status?: string; type?: string } | void>({
      query: (params) => ({ url: '/incidents', params: params ?? {} }),
      providesTags: ['Incident'],
    }),
    reportIncident: builder.mutation<{ data: SafetyIncident }, ReportIncidentPayload>({
      query: (body) => ({ url: '/incidents', method: 'POST', body }),
      invalidatesTags: ['Incident', 'Report'],
    }),
    investigateIncident: builder.mutation<{ data: SafetyIncident }, { id: number; investigator_id: number }>({
      query: ({ id, ...body }) => ({ url: `/incidents/${id}/investigate`, method: 'PATCH', body }),
      invalidatesTags: ['Incident', 'Report'],
    }),
    recordIncidentFindings: builder.mutation<
      { data: SafetyIncident },
      { id: number; root_cause: string; corrective_action: string; action_due_date?: string }
    >({
      query: ({ id, ...body }) => ({ url: `/incidents/${id}/findings`, method: 'PATCH', body }),
      invalidatesTags: ['Incident'],
    }),
    closeIncident: builder.mutation<{ data: SafetyIncident }, number>({
      query: (id) => ({ url: `/incidents/${id}/close`, method: 'PATCH' }),
      invalidatesTags: ['Incident', 'Report'],
    }),

    // ---- PPE
    getPpeChecks: builder.query<PaginatedResponse<PpeCheck>, ProjectFilter>({
      query: (params) => ({ url: '/ppe-checks', params: params ?? {} }),
      providesTags: ['Ppe'],
    }),
    createPpeCheck: builder.mutation<
      { data: PpeCheck },
      Pick<PpeCheck, 'project_id' | 'check_date' | 'workers_checked' | 'workers_compliant'> & {
        missing_items?: Record<string, number>;
        remarks?: string;
      }
    >({
      query: (body) => ({ url: '/ppe-checks', method: 'POST', body }),
      invalidatesTags: ['Ppe', 'Report'],
    }),

    // ---- training & certification
    getTrainings: builder.query<PaginatedResponse<SafetyTraining>, ProjectFilter>({
      query: (params) => ({ url: '/trainings', params: params ?? {} }),
      providesTags: ['Training'],
    }),
    createTraining: builder.mutation<{ data: SafetyTraining }, Omit<SafetyTraining, 'id'>>({
      query: (body) => ({ url: '/trainings', method: 'POST', body }),
      invalidatesTags: ['Training', 'Report'],
    }),
    getCertifications: builder.query<PaginatedResponse<SafetyCertification>, { status?: string; search?: string } | void>({
      query: (params) => ({ url: '/certifications', params: params ?? {} }),
      providesTags: ['Certification'],
    }),
    createCertification: builder.mutation<{ data: SafetyCertification }, Omit<SafetyCertification, 'id' | 'status'>>({
      query: (body) => ({ url: '/certifications', method: 'POST', body }),
      invalidatesTags: ['Certification', 'Report'],
    }),
    deleteCertification: builder.mutation<void, number>({
      query: (id) => ({ url: `/certifications/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Certification', 'Report'],
    }),

    // ---- report
    getComplianceReport: builder.query<{ data: ComplianceReport }, { project_id?: number; from?: string; to?: string } | void>({
      query: (params) => ({ url: '/reports/compliance', params: params ?? {} }),
      providesTags: ['Report'],
    }),
  }),
});

export const {
  useGetChecklistsQuery,
  useCreateChecklistMutation,
  useGetAuditsQuery,
  useGetAuditQuery,
  useScheduleAuditMutation,
  useCompleteAuditMutation,
  useGetIncidentsQuery,
  useReportIncidentMutation,
  useInvestigateIncidentMutation,
  useRecordIncidentFindingsMutation,
  useCloseIncidentMutation,
  useGetPpeChecksQuery,
  useCreatePpeCheckMutation,
  useGetTrainingsQuery,
  useCreateTrainingMutation,
  useGetCertificationsQuery,
  useCreateCertificationMutation,
  useDeleteCertificationMutation,
  useGetComplianceReportQuery,
} = safetyApi;
