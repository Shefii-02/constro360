import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { SerializedError } from '@reduxjs/toolkit';

/**
 * Turns an RTK Query error into a readable message, preferring Laravel's
 * first validation error, then its `message`, then a generic fallback.
 */
export function rtkErrorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  const e = err as FetchBaseQueryError | SerializedError | undefined;
  if (e && 'status' in e) {
    const data = e.data as { message?: string; errors?: Record<string, string[]> } | undefined;
    const firstFieldError = data?.errors ? Object.values(data.errors)[0]?.[0] : undefined;
    return firstFieldError ?? data?.message ?? fallback;
  }
  return (e as SerializedError | undefined)?.message ?? fallback;
}
