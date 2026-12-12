import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';

import featureAccessReducer from '../modules/company/shared/store/featureAccessSlice';

// ---------------------------------------------------------------------
// CRM
// ---------------------------------------------------------------------
import { leadApi } from '../modules/company/crm/api/leadApi';
import { siteVisitApi } from '../modules/company/crm/api/siteVisitApi';
import leadUiReducer from '../modules/company/crm/store/leadUiSlice';
import { leadFollowUpApi } from '../modules/company/crm';

// ---------------------------------------------------------------------
// Estimation
// ---------------------------------------------------------------------
import { estimationApi } from '../modules/company/estimation/api/estimationApi';
import estimationUiReducer from '../modules/company/estimation/store/estimationUiSlice';

// ---------------------------------------------------------------------
// Project
// ---------------------------------------------------------------------
import { projectApi } from '../modules/company/project-execution/api/projectApi';
import projectUiReducer from '../modules/company/project-execution/store/projectUiSlice';

// ---------------------------------------------------------------------
// Proposal
// ---------------------------------------------------------------------
import { proposalApi } from '../modules/company/proposal/api/proposalApi';
import proposalUiReducer from '../modules/company/proposal/store/proposalUiSlice';


// ---------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------
import { inventoryApi } from '../modules/company/inventory/api/inventoryApi';
import inventoryUiReducer from '../modules/company/inventory/store/inventoryUiSlice';

// ---------------------------------------------------------------------
// Procurement
// ---------------------------------------------------------------------
import { procurementApi } from '../modules/company/procurement/api/procurementApi';
import procurementUiReducer from '../modules/company/procurement/store/procurementUiSlice';

// ---------------------------------------------------------------------
// Labour - project scoped
// ---------------------------------------------------------------------
import { labourApi } from '../modules/company/labour/api/labourApi';
import labourUiReducer from '../modules/company/labour/store/labourUiSlice';

// ---------------------------------------------------------------------
// Contractor
// ---------------------------------------------------------------------
import { contractorApi } from '../modules/company/contractor/api/contractorApi';
import contractorUiReducer from '../modules/company/contractor/store/contractorUiSlice';

// ---------------------------------------------------------------------
// Finance
// ---------------------------------------------------------------------
import { financeApi } from '../modules/company/finance/api/financeApi';
import financeUiReducer from '../modules/company/finance/store/financeUiSlice';

// ---------------------------------------------------------------------
// Approval Workflow
// ---------------------------------------------------------------------
import { approvalApi } from '../modules/company/approval-workflow/api/approvalApi';
import approvalUiReducer from '../modules/company/approval-workflow/store/approvalUiSlice';

// ---------------------------------------------------------------------
// DMS
// ---------------------------------------------------------------------
import { dmsApi } from '../modules/company/dms/api/dmsApi';
import dmsUiReducer from '../modules/company/dms/store/dmsUiSlice';

// ---------------------------------------------------------------------
// Equipment - project scoped
// ---------------------------------------------------------------------
import { equipmentMasterApi } from '../modules/company/equipment-management/Equipments/equipmentApi';
import equipmentUiReducer from '../modules/company/equipment-management/equipmentUiSlice';

// ---------------------------------------------------------------------
// Quality
// ---------------------------------------------------------------------
import { qualityApi } from '../modules/company/quality/api/qualityApi';
import qualityUiReducer from '../modules/company/quality/store/qualityUiSlice';

// ---------------------------------------------------------------------
// Safety
// ---------------------------------------------------------------------
import { safetyApi } from '../modules/company/safety/api/safetyApi';

// ---------------------------------------------------------------------
// Warehouse
// ---------------------------------------------------------------------
import { warehouseApi } from '../modules/company/warehouse/api/warehouseApi';

// ---------------------------------------------------------------------
// Equipment operations
// ---------------------------------------------------------------------
import { equipmentOpsApi } from '../modules/company/equipment-ops/api/equipmentOpsApi';

// ---------------------------------------------------------------------
// Analytics / BI / Platform / Mobile
// ---------------------------------------------------------------------
import { analyticsApi } from '../modules/company/analytics/api/analyticsApi';
import { executiveBiApi } from '../modules/company/executive-bi/api/executiveBiApi';
import { platformApi } from '../modules/company/platform/api/platformApi';
import { mobileApi } from '../modules/company/mobile/api/mobileApi';

// ---------------------------------------------------------------------
// Clients
// ---------------------------------------------------------------------
import { clientApi } from '../modules/company/clients/api/clientApi';
import { hrApi } from '../modules/company/hr/api/hrApi';
import { branchApi } from '../modules/company/branch/api/branchApi';
import { clientUiReducer } from '../modules/company/clients/store/clientUiSlice';

// =====================================================================
// MASTER DATA / CATALOG
// =====================================================================

// ---------------------------------------------------------------------
// BOQ Item Master
// ---------------------------------------------------------------------
import { boqItemMasterApi } from '../modules/company/boq-item-master/boqItemMasterApi';

// ---------------------------------------------------------------------
// Material Management
// ---------------------------------------------------------------------
import { materialCategoryApi } from '../modules/company/material-management/categories/api/materialCategoryApi';
import { materialMasterApi } from '../modules/company/material-management/materials/api/materialMasterApi';

// ---------------------------------------------------------------------
// Labour Management - Master Data
// ---------------------------------------------------------------------
import { skillCategoryApi } from '../modules/company/labour-management/SkillCategories/skillCategoryApi';
import { labourerApi } from '../modules/company/labour-management/Labours/labourerApi';
import { labourTypeApi } from '../modules/company/labour-management/LabourTypes/labourTypeApi';
import { labourRateApi } from '../modules/company/labour-management/LabourRates/labourRateApi';

// ---------------------------------------------------------------------
// Equipment Management - Master Data
//
// IMPORTANT:
// `equipmentApi` above is the project-scoped Equipment module.
// `equipmentRateApi` belongs to Equipment Management master data.
//
// The Equipment master itself should be exported from the equipment
// management module with a unique reducerPath if/when required.
// ---------------------------------------------------------------------
import { equipmentRateApi } from '../modules/company/equipment-management/Rates/equipmentRateApi';

// ---------------------------------------------------------------------
// Vendor Master
// ---------------------------------------------------------------------
import { vendorCategoryApi } from '../modules/company/vendor-management/Categories/vendorCategoryApi';
import { vendorApi } from '../modules/company/vendor-management/Vendors/vendorApi';
import { vendorAgreementApi } from '../modules/company/vendor-management/Agreement/vendorAgreementApi';
import { vendorDocumentApi } from '../modules/company/vendor-management/Documents/vendorDocumentApi';
import { vendorMaterialRateApi } from '../modules/company/vendor-management/vendorMaterialRateApi';
import { vendorScorecardApi } from '../modules/company/vendor-management/vendorScorecardApi';

// =====================================================================
// STORE
// =====================================================================

export const store = configureStore({
  reducer: {
    // -----------------------------------------------------------------
    // Shared
    // -----------------------------------------------------------------
    featureAccess: featureAccessReducer,

    // -----------------------------------------------------------------
    // CRM
    // -----------------------------------------------------------------
    leadUi: leadUiReducer,
    [leadApi.reducerPath]: leadApi.reducer,
    [siteVisitApi.reducerPath]: siteVisitApi.reducer,
    [leadFollowUpApi.reducerPath]: leadFollowUpApi.reducer,

    // -----------------------------------------------------------------
    // Estimation
    // -----------------------------------------------------------------
    estimationUi: estimationUiReducer,
    [estimationApi.reducerPath]: estimationApi.reducer,

    // -----------------------------------------------------------------
    // Project
    // -----------------------------------------------------------------
    projectUi: projectUiReducer,
    [projectApi.reducerPath]: projectApi.reducer,

    // -----------------------------------------------------------------
    // Proposal
    // -----------------------------------------------------------------
    proposalUi: proposalUiReducer,
    [proposalApi.reducerPath]: proposalApi.reducer,



    // -----------------------------------------------------------------
    // Inventory
    // -----------------------------------------------------------------
    inventoryUi: inventoryUiReducer,
    [inventoryApi.reducerPath]: inventoryApi.reducer,

    // -----------------------------------------------------------------
    // Procurement
    // -----------------------------------------------------------------
    procurementUi: procurementUiReducer,
    [procurementApi.reducerPath]: procurementApi.reducer,

    // -----------------------------------------------------------------
    // Labour - project scoped
    // -----------------------------------------------------------------
    labourUi: labourUiReducer,
    [labourApi.reducerPath]: labourApi.reducer,

    // -----------------------------------------------------------------
    // Contractor
    // -----------------------------------------------------------------
    contractorUi: contractorUiReducer,
    [contractorApi.reducerPath]: contractorApi.reducer,

    // -----------------------------------------------------------------
    // Finance
    // -----------------------------------------------------------------
    financeUi: financeUiReducer,
    [financeApi.reducerPath]: financeApi.reducer,

    // -----------------------------------------------------------------
    // Approval
    // -----------------------------------------------------------------
    approvalUi: approvalUiReducer,
    [approvalApi.reducerPath]: approvalApi.reducer,

    // -----------------------------------------------------------------
    // Documents
    // -----------------------------------------------------------------
    dmsUi: dmsUiReducer,
    [dmsApi.reducerPath]: dmsApi.reducer,

    // -----------------------------------------------------------------
    // Equipment - project scoped
    // -----------------------------------------------------------------
    equipmentUi: equipmentUiReducer,
    [equipmentMasterApi.reducerPath]: equipmentMasterApi.reducer,

    // -----------------------------------------------------------------
    // Quality
    // -----------------------------------------------------------------
    qualityUi: qualityUiReducer,
    [qualityApi.reducerPath]: qualityApi.reducer,

    // -----------------------------------------------------------------
    // Safety
    // -----------------------------------------------------------------
    [safetyApi.reducerPath]: safetyApi.reducer,

    // -----------------------------------------------------------------
    // Warehouse
    // -----------------------------------------------------------------
    [warehouseApi.reducerPath]: warehouseApi.reducer,

    // -----------------------------------------------------------------
    // Equipment operations
    // -----------------------------------------------------------------
    [equipmentOpsApi.reducerPath]: equipmentOpsApi.reducer,

    // -----------------------------------------------------------------
    // Analytics
    // -----------------------------------------------------------------
    [analyticsApi.reducerPath]: analyticsApi.reducer,

    // -----------------------------------------------------------------
    // Executive BI
    // -----------------------------------------------------------------
    [executiveBiApi.reducerPath]: executiveBiApi.reducer,

    // -----------------------------------------------------------------
    // Platform
    // -----------------------------------------------------------------
    [platformApi.reducerPath]: platformApi.reducer,

    // -----------------------------------------------------------------
    // Mobile
    // -----------------------------------------------------------------
    [mobileApi.reducerPath]: mobileApi.reducer,

    // -----------------------------------------------------------------
    // Clients
    // -----------------------------------------------------------------
    clientUi: clientUiReducer,
    [clientApi.reducerPath]: clientApi.reducer,
    [hrApi.reducerPath]: hrApi.reducer,
    [branchApi.reducerPath]: branchApi.reducer,

    // =================================================================
    // MASTER DATA / CATALOG
    // =================================================================

    // -----------------------------------------------------------------
    // BOQ Item Master
    // -----------------------------------------------------------------
    [boqItemMasterApi.reducerPath]: boqItemMasterApi.reducer,

    // -----------------------------------------------------------------
    // Material Management
    // -----------------------------------------------------------------
    [materialCategoryApi.reducerPath]:
      materialCategoryApi.reducer,

    [materialMasterApi.reducerPath]:
      materialMasterApi.reducer,

    // -----------------------------------------------------------------
    // Labour Management
    // -----------------------------------------------------------------
    [skillCategoryApi.reducerPath]:
      skillCategoryApi.reducer,

    [labourerApi.reducerPath]:
      labourerApi.reducer,

    [labourTypeApi.reducerPath]:
      labourTypeApi.reducer,

    [labourRateApi.reducerPath]:
      labourRateApi.reducer,

    // -----------------------------------------------------------------
    // Equipment Management
    // -----------------------------------------------------------------
    [equipmentRateApi.reducerPath]:
      equipmentRateApi.reducer,

    // -----------------------------------------------------------------
    // Vendor Master
    // -----------------------------------------------------------------
    [vendorCategoryApi.reducerPath]:
      vendorCategoryApi.reducer,

    [vendorApi.reducerPath]:
      vendorApi.reducer,

    [vendorAgreementApi.reducerPath]:
      vendorAgreementApi.reducer,

    [vendorDocumentApi.reducerPath]:
      vendorDocumentApi.reducer,

    [vendorMaterialRateApi.reducerPath]:
      vendorMaterialRateApi.reducer,

    [vendorScorecardApi.reducerPath]:
      vendorScorecardApi.reducer,
  },

  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      // ===============================================================
      // CRM
      // ===============================================================
      leadApi.middleware,
      siteVisitApi.middleware,
      leadFollowUpApi.middleware,

      // ===============================================================
      // Estimation
      // ===============================================================
      estimationApi.middleware,

      // ===============================================================
      // Project
      // ===============================================================
      projectApi.middleware,

      // ===============================================================
      // Proposal
      // ===============================================================
      proposalApi.middleware,

      // ===============================================================
      // Inventory
      // ===============================================================
      inventoryApi.middleware,

      // ===============================================================
      // Procurement
      // ===============================================================
      procurementApi.middleware,

      // ===============================================================
      // Labour - project scoped
      // ===============================================================
      labourApi.middleware,

      // ===============================================================
      // Contractor
      // ===============================================================
      contractorApi.middleware,

      // ===============================================================
      // Finance
      // ===============================================================
      financeApi.middleware,

      // ===============================================================
      // Approval
      // ===============================================================
      approvalApi.middleware,

      // ===============================================================
      // DMS
      // ===============================================================
      dmsApi.middleware,

      // ===============================================================
      // Equipment - project scoped
      // equipmentMasterApi
      equipmentMasterApi.middleware,

      // ===============================================================
      // Quality
      // ===============================================================
      qualityApi.middleware,

      // Safety
      safetyApi.middleware,

      // Warehouse
      warehouseApi.middleware,

      // Equipment operations
      equipmentOpsApi.middleware,

      // ===============================================================
      // Analytics / BI / Platform / Mobile
      // ===============================================================
      analyticsApi.middleware,
      executiveBiApi.middleware,
      platformApi.middleware,
      mobileApi.middleware,

      // ===============================================================
      // Clients
      // ===============================================================
      clientApi.middleware,
      hrApi.middleware,
      branchApi.middleware,

      // ===============================================================
      // MASTER DATA / CATALOG
      // ===============================================================

      // BOQ Item Master
      boqItemMasterApi.middleware,

      // Material Management
      materialCategoryApi.middleware,
      materialMasterApi.middleware,

      // Labour Management
      skillCategoryApi.middleware,
      labourerApi.middleware,
      labourTypeApi.middleware,
      labourRateApi.middleware,

      // Equipment Management
      equipmentRateApi.middleware,

      // Vendor Master
      vendorCategoryApi.middleware,
      vendorApi.middleware,
      vendorAgreementApi.middleware,
      vendorDocumentApi.middleware,
      vendorMaterialRateApi.middleware,
      vendorScorecardApi.middleware,
    ),
});

// =====================================================================
// RTK QUERY LISTENERS
// =====================================================================

setupListeners(store.dispatch);

// =====================================================================
// TYPES
// =====================================================================

export type RootState = ReturnType<
  typeof store.getState
>;

export type AppDispatch =
  typeof store.dispatch;