// Example wiring with react-router-dom v6.
// Drop this into your router config (or nest it under an existing layout route).

import { Route } from 'react-router-dom';

import VendorList from './Vendors/VendorList';
import VendorFormPage from './Vendors/VendorFormPage';
import VendorDetailPage from './Vendors/VendorDetailPage';
import { RequireAuth } from '../../../pages/RequireAuth';

export const vendorManagementRoutes = (
  <>

    {/* Vendor master list + basic add/edit */}
    <Route path="/vendors/vendors" element={<RequireAuth><VendorList /></RequireAuth>} />
    <Route path="/vendors/vendors/new" element={<RequireAuth><VendorFormPage /></RequireAuth>} />
    <Route path="/vendors/vendors/:id/edit" element={<RequireAuth><VendorFormPage /></RequireAuth>} />

    {/* Tab-based detail page: Overview / Agreements / Documents / Material rates / Scorecards */}
    <Route path="/vendors/vendors/:id" element={<RequireAuth><VendorDetailPage /></RequireAuth>} />
  </>
);
