import { getStoredUser } from '@/utilils/storage';

/** Roles come from the login response stored in localStorage (`auth_user.roles`). */
export function useUserRoles() {
  const user = getStoredUser<{ roles?: string[]; id?: number; name?: string }>();
  const roles = user?.roles ?? [];
  const has = (r: string) => roles.includes(r);
  return {
    user, roles, has,
    isSuperAdmin: has('Super Admin'),
    isCeo: has('CEO'),
    isHrAdmin: has('Super Admin') || has('CEO') || has('HR Manager'),
    isManager: has('Project Manager'),
    isSiteEngineer: has('Site Engineer'),
    isFieldStaff: has('Field Staff') || has('Site Engineer'),
  };
}
