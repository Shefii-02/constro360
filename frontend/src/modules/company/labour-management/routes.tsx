// Example wiring with react-router-dom v6.
// Drop this into your router config (or nest it under an existing layout route).

import { Route } from 'react-router-dom';

import SkillCategoriesTabs from './SkillCategories/SkillCategoriesTabs';

import LabourerList from './Labours/LabourerList';
import LabourerFormPage from './Labours/LabourerFormPage';

import LabourTypeList from './/LabourTypes/LabourTypeList';

import LabourRateList from './LabourRates/LabourRateList';
import { RequireAuth } from '../../../pages/RequireAuth';

export const labourManagementRoutes = (
  <>
    {/* Skill categories tab page — click a skill to open the labourer drawer */}
    <Route path="/labour/skill-categories" element={<RequireAuth><SkillCategoriesTabs /></RequireAuth>} />

    {/* Standalone labourers CRUD across all skill categories */}
    <Route path="/labour/labourers" element={<RequireAuth><LabourerList /></RequireAuth>} />
    <Route path="/labour/labourers/new" element={<RequireAuth><LabourerFormPage /></RequireAuth>} />
    {/* <Route path="/labour/labourers/:id" element={<RequireAuth><LabourerView /></RequireAuth>} /> */}
    <Route path="/labour/labourers/:id/edit" element={<RequireAuth><LabourerFormPage /></RequireAuth>} />

    {/* Labour types CRUD */}
    <Route path="/labour/labour-types" element={<RequireAuth><LabourTypeList /></RequireAuth>} />
    {/* <Route path="/labour/labour-types/new" element={<RequireAuth><LabourTypeForm /></RequireAuth>} />
    <Route path="/labour/labour-types/:id" element={<RequireAuth><LabourTypeView /></RequireAuth>} />
    <Route path="/labour/labour-types/:id/edit" element={<RequireAuth><LabourTypeForm /></RequireAuth>} /> */}

    {/* Labour rates CRUD (no view page — table row + edit form covers it) */}
    <Route path="/labour/labour-rates" element={<RequireAuth><LabourRateList /></RequireAuth>} />
    {/* <Route path="/labour/labour-rates/new" element={<RequireAuth><LabourRateForm /></RequireAuth>} />
    <Route path="/labour/labour-rates/:id/edit" element={<RequireAuth><LabourRateForm /></RequireAuth>} /> */}
  </>
);
