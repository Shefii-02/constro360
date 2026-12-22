import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  Project,
  CreateProjectPayload,
  ProjectStatus,
  Task,
  CreateTaskPayload,
  TaskStatus,
  Issue,
  CreateIssuePayload,
  IssueStatus,
  PaginatedResponse,
  UpdateProjectPayload,
  Schedule,
  WbsItem,
  Activity,
  Milestone,
  SnagList,
  Snag,
  SnagStatus,
  SnagPhoto,
  HandoverSummary,
  HandoverDetail,
  ProjectCalendar,
} from '../types/project.types';

export const projectApi = createApi({
  reducerPath: 'projectApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/projects`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['Project', 'Task', 'Issue', 'Schedule', 'Snag', 'Handover', 'Calendar'],
  endpoints: (builder) => ({
    getProjects: builder.query<PaginatedResponse<Project>, { status?: ProjectStatus; client_id?: number; search?: string } | void>({
      query: (filters) => ({ url: '/', params: filters ?? {} }),
      providesTags: (result) =>
        result
          ? [...result.data.map((p) => ({ type: 'Project' as const, id: p.id })), { type: 'Project', id: 'LIST' }]
          : [{ type: 'Project', id: 'LIST' }],
    }),

    // The API wraps single resources as { data: {...} }.
    getProject: builder.query<Project, number>({
      query: (id) => `/${id}`,
      transformResponse: (r: { data: Project }) => r.data,
      providesTags: (_r, _e, id) => [{ type: 'Project', id }],
    }),

    createProject: builder.mutation<Project, CreateProjectPayload>({
      query: (body) => ({ url: '/', method: 'POST', body }),
      transformResponse: (r: { data: Project }) => r.data,
      invalidatesTags: [{ type: 'Project', id: 'LIST' }],
    }),

    updateProject: builder.mutation<Project, { id: number; payload: UpdateProjectPayload }>({
      query: ({ id, payload }) => ({ url: `/${id}`, method: 'PATCH', body: payload }),
      transformResponse: (r: { data: Project }) => r.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Project', id }, { type: 'Project', id: 'LIST' }],
    }),

    deleteProject: builder.mutation<void, number>({
      query: (id) => ({ url: `/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [{ type: 'Project', id }, { type: 'Project', id: 'LIST' }],
    }),

    updateProjectStatus: builder.mutation<Project, { id: number; status: ProjectStatus }>({
      query: ({ id, status }) => ({ url: `/${id}/status`, method: 'PATCH', body: { status } }),
      transformResponse: (r: { data: Project }) => r.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Project', id }, { type: 'Project', id: 'LIST' }],
    }),

    assignTeamMember: builder.mutation<void, { projectId: number; user_id: number; role_in_project?: string }>({
      query: ({ projectId, ...body }) => ({ url: `/${projectId}/team`, method: 'POST', body }),
      invalidatesTags: (_r, _e, { projectId }) => [{ type: 'Project', id: projectId }],
    }),

    getSchedule: builder.query<Schedule, number>({
      query: (projectId) => `/${projectId}/schedule`,
      transformResponse: (r: { data: Schedule }) => r.data,
      providesTags: (_r, _e, id) => [{ type: 'Schedule', id }],
    }),

    createWbsItem: builder.mutation<WbsItem, { project_id: number; name: string }>({
      query: (body) => ({ url: '/wbs-items', method: 'POST', body }),
      invalidatesTags: (_r, _e, { project_id }) => [{ type: 'Schedule', id: project_id }],
    }),

    createActivity: builder.mutation<Activity, { projectId: number; wbsItemId: number; name: string; planned_start?: string; planned_end?: string }>({
      query: ({ wbsItemId, name, planned_start, planned_end }) => ({
        url: `/wbs-items/${wbsItemId}/activities`,
        method: 'POST',
        body: { name, planned_start, planned_end },
      }),
      invalidatesTags: (_r, _e, { projectId }) => [{ type: 'Schedule', id: projectId }],
    }),

    updateActivity: builder.mutation<Activity, { projectId: number; id: number; payload: Partial<Activity> }>({
      query: ({ id, payload }) => ({ url: `/activities/${id}`, method: 'PATCH', body: payload }),
      invalidatesTags: (_r, _e, { projectId }) => [{ type: 'Schedule', id: projectId }],
    }),

    createMilestone: builder.mutation<Milestone, { projectId: number; name: string; target_date: string }>({
      query: ({ projectId, ...body }) => ({ url: `/${projectId}/milestones`, method: 'POST', body }),
      invalidatesTags: (_r, _e, { projectId }) => [{ type: 'Schedule', id: projectId }, { type: 'Project', id: projectId }],
    }),

    updateMilestone: builder.mutation<Milestone, { projectId: number; id: number; payload: { name?: string; target_date?: string } }>({
      query: ({ id, payload }) => ({ url: `/milestones/${id}`, method: 'PATCH', body: payload }),
      invalidatesTags: (_r, _e, { projectId }) => [{ type: 'Schedule', id: projectId }],
    }),

    achieveMilestone: builder.mutation<Milestone, { projectId: number; id: number }>({
      query: ({ id }) => ({ url: `/milestones/${id}/achieve`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, { projectId }) => [{ type: 'Schedule', id: projectId }],
    }),

    deleteMilestone: builder.mutation<void, { projectId: number; id: number }>({
      query: ({ id }) => ({ url: `/milestones/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, { projectId }) => [{ type: 'Schedule', id: projectId }],
    }),

    removeTeamMember: builder.mutation<void, { projectId: number; userId: number }>({
      query: ({ projectId, userId }) => ({ url: `/${projectId}/team/${userId}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, { projectId }) => [{ type: 'Project', id: projectId }],
    }),

    getProjectCalendar: builder.query<ProjectCalendar, { projectId: number; from: string; to: string }>({
      query: ({ projectId, from, to }) => ({ url: `/${projectId}/calendar`, params: { from, to } }),
      transformResponse: (r: { data: ProjectCalendar }) => r.data,
      // Anything that changes project work can change the calendar.
      providesTags: [{ type: 'Calendar', id: 'ALL' }, { type: 'Schedule' }, { type: 'Task' }, { type: 'Snag' }],
    }),

    // ---- Snag / punch list ----
    getSnags: builder.query<SnagList, { projectId: number; status?: string; priority?: string; search?: string; overdue?: boolean; page?: number }>({
      query: ({ projectId, ...params }) => ({ url: `/${projectId}/snags`, params }),
      providesTags: [{ type: 'Snag', id: 'LIST' }],
    }),
    getSnag: builder.query<Snag, number>({
      query: (id) => `/snags/${id}`,
      transformResponse: (r: { data: Snag }) => r.data,
      providesTags: (_r, _e, id) => [{ type: 'Snag', id }],
    }),
    createSnag: builder.mutation<Snag, { projectId: number; title: string; description?: string; location?: string; category?: string; priority?: string; assigned_to?: number; due_date?: string }>({
      query: ({ projectId, ...body }) => ({ url: `/${projectId}/snags`, method: 'POST', body }),
      transformResponse: (r: { data: Snag }) => r.data,
      invalidatesTags: [{ type: 'Snag', id: 'LIST' }, { type: 'Handover', id: 'LIST' }],
    }),
    updateSnag: builder.mutation<Snag, { id: number; payload: Partial<{ title: string; description: string | null; location: string | null; category: string; priority: string; assigned_to: number | null; due_date: string | null }> }>({
      query: ({ id, payload }) => ({ url: `/snags/${id}`, method: 'PATCH', body: payload }),
      transformResponse: (r: { data: Snag }) => r.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Snag', id }, { type: 'Snag', id: 'LIST' }],
    }),
    setSnagStatus: builder.mutation<Snag, { id: number; status: SnagStatus; note?: string }>({
      query: ({ id, ...body }) => ({ url: `/snags/${id}/status`, method: 'PATCH', body }),
      transformResponse: (r: { data: Snag }) => r.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Snag', id }, { type: 'Snag', id: 'LIST' }, { type: 'Handover', id: 'LIST' }],
    }),
    commentSnag: builder.mutation<Snag, { id: number; note: string }>({
      query: ({ id, note }) => ({ url: `/snags/${id}/comments`, method: 'POST', body: { note } }),
      transformResponse: (r: { data: Snag }) => r.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Snag', id }],
    }),
    uploadSnagPhoto: builder.mutation<SnagPhoto, { id: number; form: FormData }>({
      query: ({ id, form }) => ({ url: `/snags/${id}/photos`, method: 'POST', body: form }),
      transformResponse: (r: { data: SnagPhoto }) => r.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Snag', id }, { type: 'Snag', id: 'LIST' }],
    }),
    deleteSnag: builder.mutation<void, number>({
      query: (id) => ({ url: `/snags/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Snag', id: 'LIST' }, { type: 'Handover', id: 'LIST' }],
    }),

    // ---- Handover checklists ----
    getHandovers: builder.query<{ data: HandoverSummary[]; open_snags: number }, number>({
      query: (projectId) => `/${projectId}/handovers`,
      providesTags: [{ type: 'Handover', id: 'LIST' }],
    }),
    getHandover: builder.query<HandoverDetail, number>({
      query: (id) => `/handovers/${id}`,
      transformResponse: (r: { data: HandoverDetail }) => r.data,
      providesTags: (_r, _e, id) => [{ type: 'Handover', id }],
    }),
    createHandover: builder.mutation<HandoverDetail, { projectId: number; name: string; use_template: boolean }>({
      query: ({ projectId, ...body }) => ({ url: `/${projectId}/handovers`, method: 'POST', body }),
      transformResponse: (r: { data: HandoverDetail }) => r.data,
      invalidatesTags: [{ type: 'Handover', id: 'LIST' }],
    }),
    deleteHandover: builder.mutation<void, number>({
      query: (id) => ({ url: `/handovers/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Handover', id: 'LIST' }],
    }),
    addHandoverItem: builder.mutation<HandoverDetail, { handoverId: number; section: string; title: string }>({
      query: ({ handoverId, ...body }) => ({ url: `/handovers/${handoverId}/items`, method: 'POST', body }),
      transformResponse: (r: { data: HandoverDetail }) => r.data,
      invalidatesTags: (_r, _e, { handoverId }) => [{ type: 'Handover', id: handoverId }, { type: 'Handover', id: 'LIST' }],
    }),
    updateHandoverItem: builder.mutation<HandoverDetail, { handoverId: number; itemId: number; payload: { is_done?: boolean; remarks?: string | null } }>({
      query: ({ itemId, payload }) => ({ url: `/handover-items/${itemId}`, method: 'PATCH', body: payload }),
      transformResponse: (r: { data: HandoverDetail }) => r.data,
      invalidatesTags: (_r, _e, { handoverId }) => [{ type: 'Handover', id: handoverId }, { type: 'Handover', id: 'LIST' }],
    }),
    deleteHandoverItem: builder.mutation<HandoverDetail, { handoverId: number; itemId: number }>({
      query: ({ itemId }) => ({ url: `/handover-items/${itemId}`, method: 'DELETE' }),
      transformResponse: (r: { data: HandoverDetail }) => r.data,
      invalidatesTags: (_r, _e, { handoverId }) => [{ type: 'Handover', id: handoverId }, { type: 'Handover', id: 'LIST' }],
    }),
    signOffHandover: builder.mutation<HandoverDetail, { handoverId: number; signed_off_by_name: string; remarks?: string }>({
      query: ({ handoverId, ...body }) => ({ url: `/handovers/${handoverId}/sign-off`, method: 'POST', body }),
      transformResponse: (r: { data: HandoverDetail }) => r.data,
      invalidatesTags: (_r, _e, { handoverId }) => [{ type: 'Handover', id: handoverId }, { type: 'Handover', id: 'LIST' }],
    }),

    getTasks: builder.query<PaginatedResponse<Task>, { project_id?: number; assigned_to?: number; status?: TaskStatus } | void>({
      query: (filters) => ({ url: '/tasks', params: filters ?? {} }),
      providesTags: [{ type: 'Task', id: 'LIST' }],
    }),

    createTask: builder.mutation<Task, CreateTaskPayload>({
      query: (body) => ({ url: '/tasks', method: 'POST', body }),
      invalidatesTags: [{ type: 'Task', id: 'LIST' }],
    }),

    updateTaskStatus: builder.mutation<Task, { id: number; status: TaskStatus }>({
      query: ({ id, status }) => ({ url: `/tasks/${id}/status`, method: 'PATCH', body: { status } }),
      invalidatesTags: [{ type: 'Task', id: 'LIST' }],
    }),

    createIssue: builder.mutation<Issue, CreateIssuePayload>({
      query: (body) => ({ url: '/issues', method: 'POST', body }),
      invalidatesTags: [{ type: 'Issue', id: 'LIST' }],
    }),

    updateIssueStatus: builder.mutation<Issue, { id: number; status: IssueStatus }>({
      query: ({ id, status }) => ({ url: `/issues/${id}/status`, method: 'PATCH', body: { status } }),
      invalidatesTags: [{ type: 'Issue', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetProjectsQuery,
  useGetProjectQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
  useUpdateProjectStatusMutation,
  useAssignTeamMemberMutation,
  useGetScheduleQuery,
  useCreateWbsItemMutation,
  useCreateActivityMutation,
  useUpdateActivityMutation,
  useCreateMilestoneMutation,
  useUpdateMilestoneMutation,
  useAchieveMilestoneMutation,
  useDeleteMilestoneMutation,
  useRemoveTeamMemberMutation,
  useGetProjectCalendarQuery,
  useGetSnagsQuery,
  useGetSnagQuery,
  useCreateSnagMutation,
  useUpdateSnagMutation,
  useSetSnagStatusMutation,
  useCommentSnagMutation,
  useUploadSnagPhotoMutation,
  useDeleteSnagMutation,
  useGetHandoversQuery,
  useGetHandoverQuery,
  useCreateHandoverMutation,
  useDeleteHandoverMutation,
  useAddHandoverItemMutation,
  useUpdateHandoverItemMutation,
  useDeleteHandoverItemMutation,
  useSignOffHandoverMutation,
  useGetTasksQuery,
  useCreateTaskMutation,
  useUpdateTaskStatusMutation,
  useCreateIssueMutation,
  useUpdateIssueStatusMutation,
} = projectApi;
