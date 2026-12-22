import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { Dpr, DprPayload, DprPrefill, SiteMediaPayload, SyncQueueItem } from '../types/mobile.types';

interface Paginated<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export const mobileApi = createApi({
  reducerPath: 'mobileApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/mobile`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['SyncQueue', 'Dpr'],
  endpoints: (builder) => ({
    registerDevice: builder.mutation<void, { fcm_token: string; platform: 'android' | 'ios' }>({
      query: (body) => ({ url: '/devices', method: 'POST', body }),
    }),

    submitDpr: builder.mutation<Dpr, DprPayload>({
      query: (body) => ({ url: '/dprs', method: 'POST', body }),
      transformResponse: (r: { data: Dpr }) => r.data,
      invalidatesTags: [{ type: 'Dpr', id: 'LIST' }],
    }),

    getDprs: builder.query<Paginated<Dpr>, { project_id?: number; page?: number; per_page?: number }>({
      query: (params) => ({ url: '/dprs', params }),
      providesTags: [{ type: 'Dpr', id: 'LIST' }],
    }),

    getDpr: builder.query<Dpr, number>({
      query: (id) => `/dprs/${id}`,
      transformResponse: (r: { data: Dpr }) => r.data,
      providesTags: (_r, _e, id) => [{ type: 'Dpr', id }],
    }),

    getDprPrefill: builder.query<DprPrefill, { project_id: number; date: string }>({
      query: (params) => ({ url: '/dprs/prefill', params }),
      transformResponse: (r: { data: DprPrefill }) => r.data,
    }),

    // Photo upload: multipart, with where/when the photo was taken.
    uploadDprPhoto: builder.mutation<{ id: number; url: string }, FormData>({
      query: (body) => ({ url: '/site-media/upload', method: 'POST', body }),
      transformResponse: (r: { data: { id: number; url: string } }) => r.data,
      invalidatesTags: [{ type: 'Dpr', id: 'LIST' }],
    }),

    uploadSiteMedia: builder.mutation<void, SiteMediaPayload>({
      query: (body) => ({ url: '/site-media', method: 'POST', body }),
    }),

    /**
     * Offline-first pattern: components call this the same way whether
     * online or offline — a service worker / local queue on the client
     * is what would actually intercept failed requests and replay them
     * through this same endpoint once connectivity returns. That
     * interception layer isn't implemented here (browser/native concern,
     * not an API concern) — this is the server side the client syncs against.
     */
    enqueueOfflineAction: builder.mutation<SyncQueueItem, { action_type: string; payload: Record<string, unknown> }>({
      query: (body) => ({ url: '/sync-queue', method: 'POST', body }),
      invalidatesTags: [{ type: 'SyncQueue', id: 'LIST' }],
    }),

    getPendingSyncItems: builder.query<SyncQueueItem[], void>({
      query: () => '/sync-queue',
      providesTags: [{ type: 'SyncQueue', id: 'LIST' }],
    }),
  }),
});

export const {
  useRegisterDeviceMutation,
  useSubmitDprMutation,
  useGetDprsQuery,
  useGetDprQuery,
  useGetDprPrefillQuery,
  useUploadDprPhotoMutation,
  useUploadSiteMediaMutation,
  useEnqueueOfflineActionMutation,
  useGetPendingSyncItemsQuery,
} = mobileApi;
