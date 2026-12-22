import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// ----------------------------------------------------------------
// Matches: SELECT id, vendor_id, doc_type, file_url, verified,
// verified_by, created_at, updated_at, deleted_at FROM vendor_documents
// ----------------------------------------------------------------
export interface VendorDocument {
  id: number;
  vendor_id: number;
  doc_type: string;
  file_url: string;
  verified: boolean;
  verified_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CreateVendorDocumentPayload {
  vendor_id: number;
  doc_type: string;
  file_url: string;
}

export interface UpdateVendorDocumentPayload {
  doc_type?: string;
  file_url?: string;
  verified?: boolean;
  verified_by?: string;
}

export interface VendorDocumentFilters {
  vendor_id?: number;
  verified?: boolean;
  page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export const vendorDocumentApi = createApi({
  reducerPath: 'vendorDocumentApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/vendors/vendor-documents`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['VendorDocument'],
  endpoints: (builder) => ({
    // GET /vendor-documents?vendor_id=&verified=&page=
    getVendorDocuments: builder.query<PaginatedResponse<VendorDocument>, VendorDocumentFilters | void>({
      query: (filters) => ({ url: '/', params: filters ?? {} }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map((d) => ({ type: 'VendorDocument' as const, id: d.id })),
              { type: 'VendorDocument', id: 'LIST' },
            ]
          : [{ type: 'VendorDocument', id: 'LIST' }],
    }),

    createVendorDocument: builder.mutation<VendorDocument, CreateVendorDocumentPayload>({
      query: (body) => ({ url: '/', method: 'POST', body }),
      invalidatesTags: [{ type: 'VendorDocument', id: 'LIST' }],
    }),

    updateVendorDocument: builder.mutation<
      VendorDocument,
      { id: number; payload: UpdateVendorDocumentPayload }
    >({
      query: ({ id, payload }) => ({ url: `/${id}`, method: 'PATCH', body: payload }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'VendorDocument', id },
        { type: 'VendorDocument', id: 'LIST' },
      ],
    }),

    // Convenience endpoint for the common "mark verified" action
    verifyVendorDocument: builder.mutation<VendorDocument, { id: number; verified_by: string }>({
      query: ({ id, verified_by }) => ({
        url: `/${id}`,
        method: 'PATCH',
        body: { verified: true, verified_by },
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'VendorDocument', id },
        { type: 'VendorDocument', id: 'LIST' },
      ],
    }),

    // soft delete
    deleteVendorDocument: builder.mutation<void, number>({
      query: (id) => ({ url: `/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'VendorDocument', id },
        { type: 'VendorDocument', id: 'LIST' },
      ],
    }),

    restoreVendorDocument: builder.mutation<VendorDocument, number>({
      query: (id) => ({ url: `/${id}/restore`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'VendorDocument', id },
        { type: 'VendorDocument', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetVendorDocumentsQuery,
  useCreateVendorDocumentMutation,
  useUpdateVendorDocumentMutation,
  useVerifyVendorDocumentMutation,
  useDeleteVendorDocumentMutation,
  useRestoreVendorDocumentMutation,
} = vendorDocumentApi;
