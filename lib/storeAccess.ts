/** Capabilities returned from /auth/me (and login). */
export type StoreAccessUser = {
  role?: string;
  canManageStore?: boolean;
  canManagePlatform?: boolean;
  membershipRole?: string | null;
  tenantId?: string | null;
  storeId?: string | null;
  tenantName?: string | null;
  storeName?: string | null;
} | null | undefined;

export function canManageStore(user: StoreAccessUser): boolean {
  if (!user) return false;
  if (user.canManageStore === true) return true;
  // Backward compatible until clients refresh tokens/session
  return user.role === 'admin';
}

export function canManagePlatform(user: StoreAccessUser): boolean {
  if (!user) return false;
  if (user.canManagePlatform === true) return true;
  return user.role === 'admin';
}

/** Store Owner (or platform Admin) — billing, settings, onboarding. */
export function isStoreOwner(user: StoreAccessUser): boolean {
  if (!user) return false;
  if (canManagePlatform(user)) return true;
  return (user.membershipRole || '').toLowerCase() === 'owner';
}

/** Day-to-day store staff (Owner or Admin membership). */
export function isStoreStaff(user: StoreAccessUser): boolean {
  if (!canManageStore(user)) return false;
  const role = (user?.membershipRole || '').toLowerCase();
  return role === 'owner' || role === 'admin' || canManagePlatform(user);
}
