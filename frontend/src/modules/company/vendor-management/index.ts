export * from './Categories/vendorCategoryApi';
// export * from './vendorApi';
// export * from './vendorAgreementApi';
// export * from './vendorDocumentApi';
// export * from './vendorMaterialRateApi';
// export * from './vendorScorecardApi';

export { default as VendorList } from './Vendors/VendorList';
export { default as VendorFormPage } from './Vendors/VendorFormPage';
export { default as VendorDetailPage } from './Vendors/VendorDetailPage';

export { default as VendorOverviewTab } from './Vendors/VendorOverviewTab';
export { default as VendorAgreementsTab } from './Agreement/VendorAgreementsTab';
export { default as VendorDocumentsTab } from './Documents/VendorDocumentsTab';
export { default as VendorMaterialRatesTab } from './VendorMaterialRatesTab';
export { default as VendorScorecardsTab } from './VendorScorecardsTab';

export { default as ConfirmDialog } from './ConfirmDialog';

export { vendorManagementRoutes } from './routes';
