import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  InspectionDetail, InspectionRow, NcrDetail, NcrRow, Paged, QualityDashboard, QualityMeta, QualityReport, Template, TemplateItem, InspectionType, NcrCategory, Severity,
} from '../types/quality.types';

const clean = (p: object | void) => Object.fromEntries(Object.entries(p ?? {}).filter(([, v]) => v !== undefined && v !== '' && v !== null));

export const qualityApi = createApi({
  reducerPath: 'qualityApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/quality`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      headers.set('Accept', 'application/json');
      return headers;
    },
  }),
  tagTypes: ['Inspection', 'Ncr', 'Template', 'Dashboard'],
  endpoints: (b) => ({
    getQualityMeta: b.query<{ data: QualityMeta }, void>({ query: () => '/meta', providesTags: ['Template'] }),
    getQualityDashboard: b.query<{ data: QualityDashboard }, { project_id?: number; months?: number } | void>({ query: (p) => ({ url: '/dashboard', params: clean(p) }), providesTags: ['Dashboard', 'Inspection', 'Ncr'] }),
    getQualityReport: b.query<{ data: QualityReport }, { project_id?: number; from?: string; to?: string }>({ query: (p) => ({ url: '/report', params: clean(p) }), providesTags: ['Inspection', 'Ncr'] }),

    getTemplates: b.query<{ data: Template[] }, { with_items?: boolean } | void>({ query: (p) => ({ url: '/checklists', params: clean(p) }), providesTags: ['Template'] }),
    getTemplate: b.query<{ data: Template & { items: TemplateItem[] } }, number>({ query: (id) => `/checklists/${id}`, providesTags: ['Template'] }),
    saveTemplate: b.mutation<void, { id?: number; data: { name: string; type: InspectionType; category?: string; description?: string; is_active?: boolean; items: { text: string; is_mandatory: boolean; is_critical: boolean }[] } }>({
      query: ({ id, data }) => ({ url: id ? `/checklists/${id}` : '/checklists', method: id ? 'PUT' : 'POST', body: data }), invalidatesTags: ['Template'],
    }),
    deleteTemplate: b.mutation<void, number>({ query: (id) => ({ url: `/checklists/${id}`, method: 'DELETE' }), invalidatesTags: ['Template'] }),

    getInspections: b.query<Paged<InspectionRow>, { project_id?: number; type?: string; status?: string; result?: string; search?: string; from?: string; to?: string; page?: number } | void>({
      query: (p) => ({ url: '/inspections', params: clean(p) }), providesTags: ['Inspection'],
    }),
    getInspection: b.query<{ data: InspectionDetail }, number>({ query: (id) => `/inspections/${id}`, providesTags: ['Inspection'] }),
    scheduleInspection: b.mutation<void, { project_id: number; type: InspectionType; title?: string; checklist_id?: number; inspection_date: string; inspector_id?: number; location?: string }>({
      query: (body) => ({ url: '/inspections', method: 'POST', body }), invalidatesTags: ['Inspection', 'Dashboard'],
    }),
    deleteInspection: b.mutation<void, number>({ query: (id) => ({ url: `/inspections/${id}`, method: 'DELETE' }), invalidatesTags: ['Inspection', 'Dashboard'] }),
    completeInspection: b.mutation<{ data: { score: number | null; result: string; failed: number; ncr_id: number | null } }, { id: number; items: { id?: number; item_text?: string; result: string; remarks?: string; is_mandatory?: boolean; is_critical?: boolean }[]; remarks?: string }>({
      query: ({ id, ...body }) => ({ url: `/inspections/${id}/complete`, method: 'PATCH', body }), invalidatesTags: ['Inspection', 'Ncr', 'Dashboard'],
    }),

    getNcrs: b.query<Paged<NcrRow>, { project_id?: number; status?: string; severity?: string; category?: string; assigned_to?: number; search?: string; page?: number } | void>({
      query: (p) => ({ url: '/ncrs', params: clean(p) }), providesTags: ['Ncr'],
    }),
    getNcr: b.query<{ data: NcrDetail }, number>({ query: (id) => `/ncrs/${id}`, providesTags: ['Ncr'] }),
    createNcr: b.mutation<void, { project_id: number; title: string; description: string; category: NcrCategory; severity: Severity; location?: string; assigned_to?: number; due_date?: string }>({
      query: (body) => ({ url: '/ncrs', method: 'POST', body }), invalidatesTags: ['Ncr', 'Dashboard'],
    }),
    updateNcr: b.mutation<void, { id: number; data: Partial<{ title: string; description: string; category: NcrCategory; severity: Severity; location: string | null; assigned_to: number | null; due_date: string | null; root_cause: string | null; preventive_action: string | null }> }>({
      query: ({ id, data }) => ({ url: `/ncrs/${id}`, method: 'PUT', body: data }), invalidatesTags: ['Ncr', 'Dashboard'],
    }),
    transitionNcr: b.mutation<void, { id: number; to: string; remarks?: string }>({ query: ({ id, ...body }) => ({ url: `/ncrs/${id}/transition`, method: 'POST', body }), invalidatesTags: ['Ncr', 'Dashboard'] }),
    deleteNcr: b.mutation<void, number>({ query: (id) => ({ url: `/ncrs/${id}`, method: 'DELETE' }), invalidatesTags: ['Ncr', 'Dashboard'] }),
    addNcrAction: b.mutation<void, { id: number; action_description: string; type: 'corrective' | 'preventive'; assigned_to?: number; due_date?: string }>({
      query: ({ id, ...body }) => ({ url: `/ncrs/${id}/corrective-actions`, method: 'POST', body }), invalidatesTags: ['Ncr'],
    }),
    completeNcrAction: b.mutation<void, { id: number; remarks?: string }>({ query: ({ id, remarks }) => ({ url: `/corrective-actions/${id}/complete`, method: 'PATCH', body: { remarks } }), invalidatesTags: ['Ncr', 'Dashboard'] }),
    deleteNcrAction: b.mutation<void, number>({ query: (id) => ({ url: `/corrective-actions/${id}`, method: 'DELETE' }), invalidatesTags: ['Ncr'] }),
  }),
});

export const {
  useGetQualityMetaQuery, useGetQualityDashboardQuery, useGetQualityReportQuery,
  useGetTemplatesQuery, useGetTemplateQuery, useSaveTemplateMutation, useDeleteTemplateMutation,
  useGetInspectionsQuery, useGetInspectionQuery, useScheduleInspectionMutation, useDeleteInspectionMutation, useCompleteInspectionMutation,
  useGetNcrsQuery, useGetNcrQuery, useCreateNcrMutation, useUpdateNcrMutation, useTransitionNcrMutation, useDeleteNcrMutation, useAddNcrActionMutation, useCompleteNcrActionMutation, useDeleteNcrActionMutation,
} = qualityApi;
