import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useProcurementPermissions() {
  return {
    canViewPOs: useFeatureFlag('PROCUREMENT', 'PROCUREMENT.PURCHASE_ORDERS', 'PROCUREMENT.PURCHASE_ORDERS.view'),
    canCreatePO: useFeatureFlag('PROCUREMENT', 'PROCUREMENT.PURCHASE_ORDERS', 'PROCUREMENT.PURCHASE_ORDERS.create'),
    canApprovePO: useFeatureFlag('PROCUREMENT', 'PROCUREMENT.APPROVAL_WORKFLOW', 'PROCUREMENT.PURCHASE_ORDERS.approve'),
    canReceiveGoods: useFeatureFlag('PROCUREMENT', 'PROCUREMENT.GOODS_RECEIPT', 'PROCUREMENT.GOODS_RECEIPT.create'),
  };
}
