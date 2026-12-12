import { Navigate } from 'react-router-dom';
import { DashboardPage } from './DashboardPage';
import { useRoleView } from '../modules/company/shared/utils/roleView';

/** "/" shows the company home for the Admin view; every other view opens its own dashboard. */
export function HomeRoute() {
  const { view } = useRoleView();
  if (view.home !== '/') return <Navigate to={view.home} replace />;
  return <DashboardPage />;
}
