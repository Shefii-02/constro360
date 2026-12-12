import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { Layout } from '../modules/company/shared/components/Layout';
import { GpsTrackerProvider } from '../modules/company/hr/hooks/GpsTracker';

export function RequireAuth({ children }: { children: ReactNode }) {
  const token = localStorage.getItem('auth_token');
  if (!token) return <Navigate to="/login" replace />;
  return (
    <GpsTrackerProvider>
      <Layout>{children}</Layout>
    </GpsTrackerProvider>
  );
}
