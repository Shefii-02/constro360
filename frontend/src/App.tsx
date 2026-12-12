import { useEffect } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';

import { RequireAuth } from './pages/RequireAuth';
import NotFoundPage from './modules/company/shared/components/NotFoundPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { HrPage, FieldAppPage } from './modules/company/hr';
import { SiteEngineerDashboardPage, ProjectManagerDashboardPage } from './modules/company/role-dashboards';
import { HomeRoute } from './pages/HomeRoute';
import { VoiceAgentPage, AiSettingsPage } from './modules/company/ai-assistant';
import { ApprovalsPage } from './modules/company/approval-workflow';
import { BranchesPage } from './modules/company/branch';

import {
  LeadDetailsPage,
  LeadsPage,
} from './modules/company/crm';

// import {
//   BoqPage,
//   EstimatePage,
//   EstimationDashboardPage,
// } from './modules/company/estimation';

import { ProjectDetailPage, ProjectsPage } from './modules/company/project-execution';
import { ProposalsPage } from './modules/company/proposal';

import { InventoryPage } from './modules/company/inventory';
import { ProcurementPage } from './modules/company/procurement';
import { LabourPage } from './modules/company/labour';
import { ContractorsPage } from './modules/company/contractor';
import { FinancePage } from './modules/company/finance';
import { DocumentsPage } from './modules/company/dms';
import { EquipmentList } from './modules/company/equipment-management';
import { QualityPage } from './modules/company/quality';
import { SafetyPage } from './modules/company/safety';
import { WarehousePage } from './modules/company/warehouse';
import { EquipmentOpsPage } from './modules/company/equipment-ops';
import { AnalyticsPage } from './modules/company/analytics';
import { ExecutiveDashboardPage } from './modules/company/executive-bi';
import { SiteEngineerHomePage } from './modules/company/mobile';

import {
  ClientsPage,
  ClientDetailsPage,
} from './modules/company/clients';
import { BoqDetailsPage } from './modules/company/estimation/pages/BoqDetailsPage';
import { EstimatePage } from './modules/company/estimation/pages/EstimatePage';
import { EstimationDashboardPage } from './modules/company/estimation/pages/EstimationDashboardPage';
import { BoqPage } from './modules/company/estimation/pages/BoqPage';
import { BoqFormPage } from './modules/company/estimation/pages/BoqFormPage';
import { BoqItemPage } from './modules/company/estimation/pages/BoqItemPage';
import { BoqBuilder } from './modules/company/estimation';

// =====================================================
// NEW: master-data / catalog modules
//
// These are separate from the existing `vendor`, `equipment`, and
// `labour` modules above (which are project-scoped). Each of these
// exports a ready-made `<Route>` fragment (already wrapped in
// RequireAuth) from its own routes.tsx — see the module's own README/
// comments for the full list of paths each fragment covers.
// =====================================================
import { boqItemMasterRoutes } from './modules/company/boq-item-master/routes';
import { materialManagementRoutes } from './modules/company/material-management/routes';
import { labourManagementRoutes } from './modules/company/labour-management/routes';
import { equipmentManagementRoutes } from './modules/company/equipment-management/routes';
import { vendorManagementRoutes } from './modules/company/vendor-management/routes';


function ScopedPage({
  Page,
  paramName,
  propName,
}: {
  Page: (props: any) => JSX.Element;
  paramName: string;
  propName: string;
}) {
  const params = useParams();

  const value = Number(params[paramName]);

  return (
    <Page
      {...{
        [propName]: value,
      }}
    />
  );
}

function LeadActionRedirect({ target }: { target: 'estimates' | 'proposals' }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const leadId = searchParams.get('lead_id') ?? searchParams.get('leadId');

  useEffect(() => {
    if (!leadId) {
      navigate('/company/crm/leads', { replace: true });
      return;
    }

    const destination =
      target === 'proposals'
        ? `/company/crm/leads/${leadId}/proposals`
        : `/company/crm/leads/${leadId}`;

    navigate(destination, { replace: true });
  }, [leadId, navigate, target]);

  return null;
}


export default function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* =====================================================
            AUTH
        ===================================================== */}

        <Route
          path="/login"
          element={<LoginPage />}
        />


        {/* =====================================================
            DASHBOARD
        ===================================================== */}

        <Route
          path="/"
          element={
            <RequireAuth>
              <HomeRoute />
            </RequireAuth>
          }
        />
        <Route path="/dashboard/admin" element={<RequireAuth><DashboardPage /></RequireAuth>} />
        <Route path="/dashboard/site-engineer" element={<RequireAuth><SiteEngineerDashboardPage /></RequireAuth>} />
        <Route path="/dashboard/project-manager" element={<RequireAuth><ProjectManagerDashboardPage /></RequireAuth>} />
        <Route path="/dashboard/ceo" element={<RequireAuth><ExecutiveDashboardPage mode="ceo" /></RequireAuth>} />

        <Route path="/assistant" element={<RequireAuth><VoiceAgentPage /></RequireAuth>} />
        <Route path="/branches" element={<RequireAuth><BranchesPage /></RequireAuth>} />
        <Route path="/documents" element={<RequireAuth><DocumentsPage /></RequireAuth>} />
        <Route path="/quality" element={<RequireAuth><QualityPage /></RequireAuth>} />
        <Route path="/approvals" element={<RequireAuth><ApprovalsPage /></RequireAuth>} />
        <Route path="/settings/ai" element={<RequireAuth><AiSettingsPage /></RequireAuth>} />

        {/* HR & staff tracking */}
        <Route path="/hr" element={<RequireAuth><HrPage /></RequireAuth>} />
        <Route path="/field" element={<RequireAuth><FieldAppPage /></RequireAuth>} />


        {/* =====================================================
            CRM / LEADS
        ===================================================== */}

        <Route
          path="/leads"
          element={
            <RequireAuth>
              <LeadsPage />
            </RequireAuth>
          }
        />

        <Route
          path="/leads/:leadId"
          element={
            <RequireAuth>
              <ScopedPage
                Page={LeadDetailsPage}
                paramName="leadId"
                propName="leadId"
              />
            </RequireAuth>
          }
        />

        {/* Backward-compatible CRM routes */}

        <Route
          path="/company/crm/leads"
          element={
            <RequireAuth>
              <LeadsPage />
            </RequireAuth>
          }
        />

        <Route
          path="/company/crm/leads/:leadId"
          element={
            <RequireAuth>
              <ScopedPage
                Page={LeadDetailsPage}
                paramName="leadId"
                propName="leadId"
              />
            </RequireAuth>
          }
        />

        <Route
          path="/company/crm/estimates/new"
          element={
            <RequireAuth>
              <LeadActionRedirect target="estimates" />
            </RequireAuth>
          }
        />

        <Route
          path="/company/crm/proposals/new"
          element={
            <RequireAuth>
              <LeadActionRedirect target="proposals" />
            </RequireAuth>
          }
        />


        {/* =====================================================
            BOQ / ESTIMATION
        ===================================================== */}

        {/* Estimation dashboard */}

        <Route
          path="/estimations"
          element={
            <RequireAuth>
              <EstimationDashboardPage />
            </RequireAuth>
          }
        />

        {/* All BOQs */}

        <Route
          path="/boqs"
          element={
            <RequireAuth>
              <BoqPage />
            </RequireAuth>
          }
        />

        <Route path="/boqs/new" element={<RequireAuth><BoqFormPage /></RequireAuth>} />
        <Route path="/boqs/:boqId/edit" element={<RequireAuth><BoqFormPage /></RequireAuth>} />
        <Route path="/boqs/:boqId/items/new" element={<RequireAuth><BoqItemPage /></RequireAuth>} />
        <Route path="/boqs/:boqId/items/:itemId/edit" element={<RequireAuth><BoqItemPage /></RequireAuth>} />

        {/* Create BOQ from lead */}

        <Route
          path="/company/crm/boqs/:leadId/new"
          element={
            <RequireAuth>
              <ScopedPage
                Page={BoqBuilder}
                paramName="leadId"
                propName="leadId"
              />
            </RequireAuth>
          }
        />

        {/* Edit/view BOQ */}

        {/* <Route
          path="/boqs/:boqId"
          element={
            <RequireAuth>
              <ScopedPage
                Page={BoqPage}
                paramName="boqId"
                propName="boqId"
              />
            </RequireAuth>
          }
        /> */}
        <Route
          path="/boqs/:boqId"
          element={
            <RequireAuth>
              <ScopedPage
                Page={BoqDetailsPage}
                paramName="boqId"
                propName="boqId"
              />
            </RequireAuth>
          }
        />

        {/* BOQ item master — catalog of reusable BOQ line items (distinct from the BOQs above) */}

        {boqItemMasterRoutes}


        {/* Create estimate from BOQ */}

        <Route
          path="/boqs/:boqId/estimate"
          element={
            <RequireAuth>
              <ScopedPage
                Page={EstimatePage}
                paramName="boqId"
                propName="boqId"
              />
            </RequireAuth>
          }
        />

        {/* Direct estimate */}

        <Route
          path="/estimates/:estimateId"
          element={
            <RequireAuth>
              <ScopedPage
                Page={EstimatePage}
                paramName="estimateId"
                propName="estimateId"
              />
            </RequireAuth>
          }
        />


        {/* =====================================================
            PROPOSALS
        ===================================================== */}

        {/* Proposal list for lead */}

        <Route
          path="/leads/:leadId/proposals"
          element={
            <RequireAuth>
              <ScopedPage
                Page={ProposalsPage}
                paramName="leadId"
                propName="leadId"
              />
            </RequireAuth>
          }
        />

        <Route
          path="/company/crm/leads/:leadId/proposals"
          element={
            <RequireAuth>
              <ScopedPage
                Page={ProposalsPage}
                paramName="leadId"
                propName="leadId"
              />
            </RequireAuth>
          }
        />

        {/* Proposal from estimate */}

        <Route
          path="/estimates/:estimateId/proposal"
          element={
            <RequireAuth>
              <ScopedPage
                Page={ProposalsPage}
                paramName="estimateId"
                propName="estimateId"
              />
            </RequireAuth>
          }
        />


        {/* =====================================================
            PROJECTS
        ===================================================== */}

        <Route
          path="/projects"
          element={
            <RequireAuth>
              <ProjectsPage />
            </RequireAuth>
          }
        />

        <Route
          path="/projects/:projectId"
          element={
            <RequireAuth>
              <ProjectDetailPage />
            </RequireAuth>
          }
        />

        <Route
          path="/projects/:projectId/inventory"
          element={
            <RequireAuth>
              <ScopedPage
                Page={InventoryPage}
                paramName="projectId"
                propName="projectId"
              />
            </RequireAuth>
          }
        />

        <Route
          path="/projects/:projectId/labour"
          element={
            <RequireAuth>
              <ScopedPage
                Page={LabourPage}
                paramName="projectId"
                propName="projectId"
              />
            </RequireAuth>
          }
        />

        <Route
          path="/projects/:projectId/documents"
          element={
            <RequireAuth>
              <ScopedPage
                Page={DocumentsPage}
                paramName="projectId"
                propName="projectId"
              />
            </RequireAuth>
          }
        />

        <Route
          path="/projects/:projectId/quality"
          element={
            <RequireAuth>
              <ScopedPage
                Page={QualityPage}
                paramName="projectId"
                propName="projectId"
              />
            </RequireAuth>
          }
        />

        <Route
          path="/equipment/operations"
          element={
            <RequireAuth>
              <EquipmentOpsPage />
            </RequireAuth>
          }
        />

        <Route
          path="/warehouses"
          element={
            <RequireAuth>
              <WarehousePage />
            </RequireAuth>
          }
        />

        <Route
          path="/safety"
          element={
            <RequireAuth>
              <SafetyPage />
            </RequireAuth>
          }
        />

        <Route
          path="/projects/:projectId/safety"
          element={
            <RequireAuth>
              <ScopedPage
                Page={SafetyPage}
                paramName="projectId"
                propName="projectId"
              />
            </RequireAuth>
          }
        />

        <Route
          path="/projects/:projectId/analytics"
          element={
            <RequireAuth>
              <ScopedPage
                Page={AnalyticsPage}
                paramName="projectId"
                propName="projectId"
              />
            </RequireAuth>
          }
        />

        <Route
          path="/mobile/:projectId"
          element={
            <RequireAuth>
              <ScopedPage
                Page={SiteEngineerHomePage}
                paramName="projectId"
                propName="projectId"
              />
            </RequireAuth>
          }
        />


        {/* =====================================================
            VENDORS (project-facing summary page)
        ===================================================== */}

        {/* Vendor master data: categories, vendor profiles, agreements,
            documents, material rates, scorecards — all under /vendors/vendors/... */}

        {vendorManagementRoutes}


        {/* =====================================================
            PROCUREMENT
        ===================================================== */}

        <Route
          path="/procurement"
          element={
            <RequireAuth>
              <ProcurementPage />
            </RequireAuth>
          }
        />


        {/* =====================================================
            LABOUR
        ===================================================== */}

        {/* <Route
          path="/labour"
          element={
            <RequireAuth>
              <LabourPage />
            </RequireAuth>
          }
        /> */}

        {/* Labour master data: skill categories, labourers (primary +
            sub-skills), labour types, labour rates — all under /labour/... */}

        {labourManagementRoutes}


        {/* =====================================================
            CONTRACTORS
        ===================================================== */}

        <Route
          path="/contractors"
          element={
            <RequireAuth>
              <ContractorsPage />
            </RequireAuth>
          }
        />


        {/* =====================================================
            FINANCE
        ===================================================== */}

        <Route
          path="/finance"
          element={
            <RequireAuth>
              <FinancePage />
            </RequireAuth>
          }
        />


        {/* =====================================================
            EQUIPMENT (project-facing summary page)
        ===================================================== */}

        <Route
          path="/equipment"
          element={
            <RequireAuth>
              <EquipmentList />
            </RequireAuth>
          }
        />

        {/* Equipment master data + rate cards — under /equipment/equipment... */}

        {equipmentManagementRoutes}


        {/* =====================================================
            MATERIALS
        ===================================================== */}

        {/* Material categories (tab → drawer) + standalone materials CRUD —
            under /inventory/material-categories and /inventory/materials */}

        {materialManagementRoutes}


        {/* =====================================================
            CLIENTS
        ===================================================== */}

        <Route
          path="/clients"
          element={
            <RequireAuth>
              <ClientsPage />
            </RequireAuth>
          }
        />

        <Route
          path="/clients/:clientId"
          element={
            <RequireAuth>
              <ClientDetailsPage />
            </RequireAuth>
          }
        />


        {/* =====================================================
            EXECUTIVE / ANALYTICS
        ===================================================== */}

        <Route
          path="/executive"
          element={
            <RequireAuth>
              <ExecutiveDashboardPage />
            </RequireAuth>
          }
        />

        <Route path="*" element={<NotFoundPage />} />

      </Routes>
    </BrowserRouter>
  );
}