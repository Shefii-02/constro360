import apiClient from '@/services/apiClient';

/** Authenticated file access: the API needs the bearer token, so we fetch as a blob rather than using a plain link. */
export async function fetchBlob(path: string): Promise<{ blob: Blob; contentType: string }> {
  const res = await apiClient.get(path, { responseType: 'blob' });
  return { blob: res.data as Blob, contentType: String(res.headers['content-type'] ?? '') };
}

export async function downloadDocument(id: number, fileName: string | null, version?: number): Promise<void> {
  const res = await apiClient.get(`/dms/documents/${id}/download`, { params: version ? { version } : undefined, responseType: 'blob' });
  // external links come back as JSON { url }
  if (String(res.headers['content-type'] ?? '').includes('application/json')) {
    const text = await (res.data as Blob).text();
    const url = JSON.parse(text).url as string | undefined;
    if (url) { window.open(url, '_blank', 'noopener'); return; }
  }
  const href = URL.createObjectURL(res.data as Blob);
  const a = document.createElement('a');
  a.href = href; a.download = fileName ?? `document-${id}`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
}

export const previewUrlFor = async (id: number): Promise<string> => URL.createObjectURL((await fetchBlob(`/dms/documents/${id}/preview`)).blob);
export const signatureUrlFor = async (approvalId: number): Promise<string> => URL.createObjectURL((await fetchBlob(`/dms/approvals/${approvalId}/signature`)).blob);

export const fileSize = (b: number | null | undefined) => (b == null ? '—' : b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : b >= 1024 ? `${Math.round(b / 1024)} KB` : `${b} B`);

export function fileIcon(mime: string | null, name: string | null): string {
  const ext = (name ?? '').split('.').pop()?.toLowerCase() ?? '';
  if (mime?.startsWith('image/')) return '🖼';
  if (mime === 'application/pdf' || ext === 'pdf') return '📕';
  if (['dwg', 'dxf', 'rvt', 'ifc', 'skp'].includes(ext)) return '📐';
  if (['xls', 'xlsx', 'csv'].includes(ext)) return '📗';
  if (['doc', 'docx', 'txt', 'rtf'].includes(ext)) return '📘';
  if (['ppt', 'pptx'].includes(ext)) return '📙';
  if (['zip', 'rar', '7z'].includes(ext)) return '🗜';
  return '📄';
}
