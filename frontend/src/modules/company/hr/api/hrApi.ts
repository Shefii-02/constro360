import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  BoardResponse, Candidate, Employee, EmployeeDetail, HrDashboard, JobOpening, LeaveBalance, LeaveRequest,
  LiveResponse, MyAttendance, Paged, PayrollRun, Payslip, PerformanceReview, SiteRow, SummaryRow, TrailResponse, AttendanceRecord,
} from '../types/hr.types';

const clean = (p: object | void) => Object.fromEntries(Object.entries(p ?? {}).filter(([, v]) => v !== undefined && v !== '' && v !== null));
export type LookupKind = 'departments' | 'designations' | 'shifts' | 'leave-types' | 'holidays';

export const hrApi = createApi({
  reducerPath: 'hrApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/hr`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      headers.set('Accept', 'application/json');
      return headers;
    },
  }),
  tagTypes: ['Dashboard', 'Employee', 'Lookup', 'Attendance', 'Leave', 'Payroll', 'Recruitment', 'Performance', 'Tracking'],
  endpoints: (b) => ({
    getHrDashboard: b.query<{ data: HrDashboard }, void>({ query: () => '/dashboard', providesTags: ['Dashboard', 'Attendance', 'Leave', 'Employee'] }),

    // ---- employees
    getEmployees: b.query<Paged<Employee>, { search?: string; department_id?: number; status?: string; field?: boolean | ''; page?: number; per_page?: number } | void>({
      query: (p) => ({ url: '/employees', params: clean(p) }), providesTags: ['Employee'],
    }),
    getEmployee: b.query<{ data: EmployeeDetail }, number>({ query: (id) => `/employees/${id}`, providesTags: ['Employee'] }),
    createEmployee: b.mutation<{ data: Employee }, Partial<Employee>>({ query: (body) => ({ url: '/employees', method: 'POST', body }), invalidatesTags: ['Employee', 'Dashboard'] }),
    updateEmployee: b.mutation<{ data: Employee }, { id: number; data: Partial<Employee> }>({ query: ({ id, data }) => ({ url: `/employees/${id}`, method: 'PUT', body: data }), invalidatesTags: ['Employee', 'Dashboard', 'Tracking'] }),
    deleteEmployee: b.mutation<void, number>({ query: (id) => ({ url: `/employees/${id}`, method: 'DELETE' }), invalidatesTags: ['Employee', 'Dashboard'] }),
    saveSalary: b.mutation<void, { id: number; data: Record<string, number | string> }>({ query: ({ id, data }) => ({ url: `/employees/${id}/salary`, method: 'POST', body: data }), invalidatesTags: ['Employee', 'Payroll'] }),
    getUnlinkedUsers: b.query<{ data: { id: number; name: string; email: string }[] }, void>({ query: () => '/employees-unlinked-users', providesTags: ['Employee'] }),
    createEmployeeFromUser: b.mutation<void, number>({ query: (userId) => ({ url: `/employees/from-user/${userId}`, method: 'POST' }), invalidatesTags: ['Employee', 'Dashboard'] }),
    getOrgChart: b.query<{ data: { id: number; name: string; manager_id: number | null; employee_code: string; department: string | null; designation: string | null }[] }, void>({ query: () => '/employees/org-chart', providesTags: ['Employee'] }),

    // ---- lookups
    getLookup: b.query<{ data: Record<string, unknown>[] }, LookupKind>({ query: (k) => `/lookups/${k}`, providesTags: (_r, _e, k) => [{ type: 'Lookup', id: k }] }),
    saveLookup: b.mutation<void, { kind: LookupKind; id?: number; data: Record<string, unknown> }>({
      query: ({ kind, id, data }) => ({ url: id ? `/lookups/${kind}/${id}` : `/lookups/${kind}`, method: id ? 'PUT' : 'POST', body: data }),
      invalidatesTags: (_r, _e, { kind }) => [{ type: 'Lookup', id: kind }, 'Employee'],
    }),
    deleteLookup: b.mutation<void, { kind: LookupKind; id: number }>({
      query: ({ kind, id }) => ({ url: `/lookups/${kind}/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, { kind }) => [{ type: 'Lookup', id: kind }],
    }),

    // ---- attendance
    getMyAttendance: b.query<{ data: MyAttendance }, void>({ query: () => '/attendance/me', providesTags: ['Attendance'] }),
    checkIn: b.mutation<{ geofence: { distance_m: number | null; inside: boolean | null }; late: boolean }, { lat: number; lng: number; accuracy?: number; project_id?: number; notes?: string; source?: string }>({
      query: (body) => ({ url: '/attendance/check-in', method: 'POST', body }), invalidatesTags: ['Attendance', 'Tracking', 'Dashboard'],
    }),
    checkOut: b.mutation<{ geofence: { distance_m: number | null; inside: boolean | null } }, { lat: number; lng: number; accuracy?: number }>({
      query: (body) => ({ url: '/attendance/check-out', method: 'POST', body }), invalidatesTags: ['Attendance', 'Tracking', 'Dashboard'],
    }),
    getAttendanceBoard: b.query<BoardResponse, { date?: string; department_id?: number } | void>({ query: (p) => ({ url: '/attendance/board', params: clean(p) }), providesTags: ['Attendance'] }),
    getAttendanceSummary: b.query<{ data: SummaryRow[]; month: string }, string>({ query: (month) => ({ url: '/attendance/summary', params: { month } }), providesTags: ['Attendance', 'Leave'] }),
    getAttendanceHistory: b.query<{ data: AttendanceRecord[] }, { employeeId: number; from?: string; to?: string }>({
      query: ({ employeeId, ...p }) => ({ url: `/attendance/history/${employeeId}`, params: clean(p) }), providesTags: ['Attendance'],
    }),
    markAttendance: b.mutation<void, { employee_id: number; date: string; status: string; check_in?: string; check_out?: string; notes?: string }>({
      query: (body) => ({ url: '/attendance/manual', method: 'POST', body }), invalidatesTags: ['Attendance', 'Dashboard'],
    }),
    sendPings: b.mutation<void, { points: { lat: number; lng: number; accuracy?: number; speed?: number; battery?: number; recorded_at?: string }[] }>({
      query: (body) => ({ url: '/tracking/ping', method: 'POST', body }),
    }),

    // ---- leave
    getLeaveBalances: b.query<{ data: LeaveBalance[] }, { employee_id?: number } | void>({ query: (p) => ({ url: '/leave/balances', params: clean(p) }), providesTags: ['Leave'] }),
    getLeaveRequests: b.query<{ data: LeaveRequest[] }, { scope?: 'mine' | 'approvals' | 'all'; status?: string; month?: string } | void>({ query: (p) => ({ url: '/leave/requests', params: clean(p) }), providesTags: ['Leave'] }),
    applyLeave: b.mutation<void, { employee_id?: number; leave_type_id: number; from_date: string; to_date: string; half_day?: boolean; reason?: string }>({ query: (body) => ({ url: '/leave/requests', method: 'POST', body }), invalidatesTags: ['Leave', 'Dashboard'] }),
    decideLeave: b.mutation<void, { id: number; decision: 'approved' | 'rejected'; remarks?: string }>({ query: ({ id, ...body }) => ({ url: `/leave/requests/${id}/decide`, method: 'PATCH', body }), invalidatesTags: ['Leave', 'Dashboard', 'Attendance'] }),
    cancelLeave: b.mutation<void, number>({ query: (id) => ({ url: `/leave/requests/${id}/cancel`, method: 'PATCH' }), invalidatesTags: ['Leave', 'Dashboard'] }),
    getLeaveCalendar: b.query<{ data: { id: number; from_date: string; to_date: string; days: string; employee: string; leave_type: string }[]; holidays: { holiday_date: string; name: string }[] }, string>({
      query: (month) => ({ url: '/leave/calendar', params: { month } }), providesTags: ['Leave'],
    }),

    // ---- payroll
    getPayrollRuns: b.query<{ data: PayrollRun[] }, void>({ query: () => '/payroll/runs', providesTags: ['Payroll'] }),
    getPayrollRun: b.query<{ data: PayrollRun; payslips: Payslip[] }, number>({ query: (id) => `/payroll/runs/${id}`, providesTags: ['Payroll'] }),
    generatePayroll: b.mutation<void, { month: string; confirm_no_attendance?: boolean }>({ query: (body) => ({ url: '/payroll/runs', method: 'POST', body }), invalidatesTags: ['Payroll', 'Dashboard'] }),
    finalizePayroll: b.mutation<void, number>({ query: (id) => ({ url: `/payroll/runs/${id}/finalize`, method: 'PATCH' }), invalidatesTags: ['Payroll', 'Dashboard'] }),
    payPayroll: b.mutation<void, number>({ query: (id) => ({ url: `/payroll/runs/${id}/pay`, method: 'PATCH' }), invalidatesTags: ['Payroll', 'Dashboard'] }),
    getMyPayslips: b.query<{ data: Payslip[] }, void>({ query: () => '/payslips/mine', providesTags: ['Payroll'] }),

    // ---- recruitment
    getOpenings: b.query<{ data: JobOpening[] }, void>({ query: () => '/recruitment/openings', providesTags: ['Recruitment'] }),
    saveOpening: b.mutation<void, { id?: number; data: Partial<JobOpening> }>({ query: ({ id, data }) => ({ url: id ? `/recruitment/openings/${id}` : '/recruitment/openings', method: id ? 'PUT' : 'POST', body: data }), invalidatesTags: ['Recruitment', 'Dashboard'] }),
    deleteOpening: b.mutation<void, number>({ query: (id) => ({ url: `/recruitment/openings/${id}`, method: 'DELETE' }), invalidatesTags: ['Recruitment', 'Dashboard'] }),
    getCandidates: b.query<{ data: Candidate[] }, { job_opening_id?: number; stage?: string } | void>({ query: (p) => ({ url: '/recruitment/candidates', params: clean(p) }), providesTags: ['Recruitment'] }),
    saveCandidate: b.mutation<void, { id?: number; data: Partial<Candidate> }>({ query: ({ id, data }) => ({ url: id ? `/recruitment/candidates/${id}` : '/recruitment/candidates', method: id ? 'PUT' : 'POST', body: data }), invalidatesTags: ['Recruitment', 'Dashboard'] }),
    deleteCandidate: b.mutation<void, number>({ query: (id) => ({ url: `/recruitment/candidates/${id}`, method: 'DELETE' }), invalidatesTags: ['Recruitment', 'Dashboard'] }),
    hireCandidate: b.mutation<void, { id: number; join_date: string; basic?: number }>({ query: ({ id, ...body }) => ({ url: `/recruitment/candidates/${id}/hire`, method: 'POST', body }), invalidatesTags: ['Recruitment', 'Employee', 'Dashboard'] }),

    // ---- performance
    getReviews: b.query<{ data: PerformanceReview[] }, { employee_id?: number } | void>({ query: (p) => ({ url: '/performance/reviews', params: clean(p) }), providesTags: ['Performance'] }),
    saveReview: b.mutation<void, { id?: number; data: Partial<PerformanceReview> }>({ query: ({ id, data }) => ({ url: id ? `/performance/reviews/${id}` : '/performance/reviews', method: id ? 'PUT' : 'POST', body: data }), invalidatesTags: ['Performance'] }),
    deleteReview: b.mutation<void, number>({ query: (id) => ({ url: `/performance/reviews/${id}`, method: 'DELETE' }), invalidatesTags: ['Performance'] }),

    // ---- tracking
    getLiveStaff: b.query<LiveResponse, { project_id?: number } | void>({ query: (p) => ({ url: '/tracking/live', params: clean(p) }), providesTags: ['Tracking'] }),
    getTrail: b.query<TrailResponse, { employeeId: number; date: string }>({ query: ({ employeeId, date }) => ({ url: `/tracking/trail/${employeeId}`, params: { date } }) }),
    getSites: b.query<{ data: SiteRow[] }, void>({ query: () => '/tracking/sites', providesTags: ['Tracking'] }),
    setSite: b.mutation<void, { id: number; site_latitude: number; site_longitude: number; geofence_radius_m?: number }>({ query: ({ id, ...body }) => ({ url: `/tracking/sites/${id}`, method: 'PATCH', body }), invalidatesTags: ['Tracking'] }),
  }),
});

export const {
  useGetHrDashboardQuery, useGetEmployeesQuery, useGetEmployeeQuery, useCreateEmployeeMutation, useUpdateEmployeeMutation, useDeleteEmployeeMutation,
  useSaveSalaryMutation, useGetUnlinkedUsersQuery, useCreateEmployeeFromUserMutation, useGetOrgChartQuery,
  useGetLookupQuery, useSaveLookupMutation, useDeleteLookupMutation,
  useGetMyAttendanceQuery, useCheckInMutation, useCheckOutMutation, useGetAttendanceBoardQuery, useGetAttendanceSummaryQuery, useGetAttendanceHistoryQuery,
  useMarkAttendanceMutation, useSendPingsMutation,
  useGetLeaveBalancesQuery, useGetLeaveRequestsQuery, useApplyLeaveMutation, useDecideLeaveMutation, useCancelLeaveMutation, useGetLeaveCalendarQuery,
  useGetPayrollRunsQuery, useGetPayrollRunQuery, useGeneratePayrollMutation, useFinalizePayrollMutation, usePayPayrollMutation, useGetMyPayslipsQuery,
  useGetOpeningsQuery, useSaveOpeningMutation, useDeleteOpeningMutation, useGetCandidatesQuery, useSaveCandidateMutation, useDeleteCandidateMutation, useHireCandidateMutation,
  useGetReviewsQuery, useSaveReviewMutation, useDeleteReviewMutation,
  useGetLiveStaffQuery, useGetTrailQuery, useGetSitesQuery, useSetSiteMutation,
} = hrApi;
