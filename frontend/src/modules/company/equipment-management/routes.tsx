// Example wiring with react-router-dom v6.
// Drop this into your router config (or nest it under an existing layout route).

import { Route } from 'react-router-dom';
import EquipmentList from './Equipments/EquipmentList';
import EquipmentRateList from './Rates/EquipmentRateList';
import EquipmentRateForm from './Rates/EquipmentRateForm';
import { RequireAuth } from '../../../pages/RequireAuth';

export const equipmentManagementRoutes = (
  <>
    {/* Equipment master CRUD */}
    <Route path="/equipment/equipment" element={<RequireAuth><EquipmentList /></RequireAuth>} />
    {/* <Route path="/equipment/equipment/new" element={<RequireAuth><EquipmentForm /></RequireAuth>} />
    <Route path="/equipment/equipment/:id" element={<RequireAuth><EquipmentView /></RequireAuth>} />
    <Route path="/equipment/equipment/:id/edit" element={<RequireAuth><EquipmentForm /></RequireAuth>} /> */}

    {/* Equipment rates CRUD (no view page — table row + edit form covers it) */}
    <Route path="/equipment/equipment-rates" element={<RequireAuth><EquipmentRateList /></RequireAuth>} />
    <Route path="/equipment/equipment-rates/new" element={<RequireAuth><EquipmentRateForm /></RequireAuth>} />
    <Route path="/equipment/equipment-rates/:id/edit" element={<RequireAuth><EquipmentRateForm /></RequireAuth>} />
  </>
);
