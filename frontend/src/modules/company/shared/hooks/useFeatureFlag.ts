import { useSelector } from 'react-redux';
import type { RootState } from '../../../../store';

export function useFeatureFlag(
  moduleCode: string,
  featureCode: string,
  _permissionCode?: string
): boolean {
  return useSelector((state: RootState) => {
    const moduleOn =
      state.featureAccess.modules[moduleCode] === true;

    const bareFeatureCode = featureCode.includes('.')
      ? featureCode.split('.').slice(1).join('.')
      : featureCode;

    const featureOn =
      state.featureAccess.features[bareFeatureCode] === true;

    return moduleOn && featureOn;
  });
}


// /**
//  * The single hook every module's components use to decide whether to render
//  * a field/section/button. Mirrors the backend's canAccess() three-part check:
//  * module enabled + feature enabled + user has the permission.
//  *
//  * Usage:
//  *   const canSeeSource = useFeatureFlag('CRM', 'CRM.LEAD_SOURCE_TRACKING', 'CRM.LEAD_SOURCE_TRACKING.view');
//  *   {canSeeSource && <LeadSourceDropdown />}
//  */
// export function useFeatureFlag(
//   moduleCode: string,
//   featureCode: string,
//   permissionCode: string
// ): boolean {
//   return useSelector((state: RootState) => {
//     const moduleOn = state.featureAccess.modules[moduleCode] ?? false;
//     const featureOn = state.featureAccess.features[featureCode] ?? false;
//     const hasPermission = state.featureAccess.permissions.includes(permissionCode);
//     return moduleOn && featureOn && hasPermission;
//   });
// }
