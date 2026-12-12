// Example wiring with react-router-dom v6.
// Drop this into your router config (or nest it under an existing layout route).

import { Route } from 'react-router-dom';
import { RequireAuth } from '../../../pages/RequireAuth';
import BoqItemMasterList from './BoqItemMasterList';
import BoqItemMasterForm from './BoqItemMasterForm';
import BoqItemMasterView from './BoqItemMasterView';

export const boqItemMasterRoutes = (
  <>
    <Route path="/estimation/boq-item-masters" element={<RequireAuth><BoqItemMasterList /></RequireAuth>} />
    <Route path="/estimation/boq-item-masters/new" element={<RequireAuth><BoqItemMasterForm /></RequireAuth>} />
    <Route path="/estimation/boq-item-masters/:id" element={<RequireAuth><BoqItemMasterView /></RequireAuth>} />
    <Route path="/estimation/boq-item-masters/:id/edit" element={<RequireAuth><BoqItemMasterForm /></RequireAuth>} />
  </>
);
