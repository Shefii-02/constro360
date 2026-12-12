// Example wiring with react-router-dom v6.
// Drop this into your router config (or nest it under an existing layout route).

import { Route } from 'react-router-dom';
import MaterialCategoriesTabs from './categories/pages/MaterialCategoriesTabs'; // was pointing at MaterialCategoriesTable
import MaterialList from './materials/pages/MaterialList';
import MaterialFormPage from './materials/pages/MaterialFormPage';
import MaterialView from './materials/pages/MaterialView';
import { RequireAuth } from '../../../pages/RequireAuth';

export const materialManagementRoutes = (
  <>
    {/* Categories tab page — click a category to open the materials drawer */}
    <Route path="/inventory/material-categories" element={<RequireAuth><MaterialCategoriesTabs /></RequireAuth>} />

    {/* Standalone materials CRUD across all categories */}
    <Route path="/inventory/materials" element={<RequireAuth><MaterialList /></RequireAuth>} />
    <Route path="/inventory/materials/new" element={<RequireAuth><MaterialFormPage /></RequireAuth>} />
    <Route path="/inventory/materials/:id" element={<RequireAuth><MaterialView /></RequireAuth>} />
    <Route path="/inventory/materials/:id/edit" element={<RequireAuth><MaterialFormPage /></RequireAuth>} />
  </>
);