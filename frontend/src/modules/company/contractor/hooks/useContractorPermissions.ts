import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useContractorPermissions() {
  return {
    canViewContractors: useFeatureFlag('CONTRACTOR', 'CONTRACTOR.CONTRACTOR_REGISTRATION', 'CONTRACTOR.CONTRACTOR_REGISTRATION.view'),
    canRegisterContractor: useFeatureFlag('CONTRACTOR', 'CONTRACTOR.CONTRACTOR_REGISTRATION', 'CONTRACTOR.CONTRACTOR_REGISTRATION.create'),
    canCreateWorkOrder: useFeatureFlag('CONTRACTOR', 'CONTRACTOR.WORK_ORDERS', 'CONTRACTOR.WORK_ORDERS.create'),
    canApproveBill: useFeatureFlag('CONTRACTOR', 'CONTRACTOR.RUNNING_BILLS', 'CONTRACTOR.RUNNING_BILLS.approve'),
    canSeeRatings: useFeatureFlag('CONTRACTOR', 'CONTRACTOR.CONTRACTOR_EVALUATION', 'CONTRACTOR.CONTRACTOR_EVALUATION.view'),
  };
}
