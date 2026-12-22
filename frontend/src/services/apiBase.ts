const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

/** Company API root used by Axios and RTK Query endpoints. */
export const API_BASE_URL = (configuredApiBaseUrl || 'https://constro360-api.univexa.in/api/company').replace(/\/$/, '');
