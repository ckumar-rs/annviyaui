import { canManagePlatform, canManageStore, type StoreAccessUser } from '@/lib/storeAccess';

const MERCHANT_ONBOARDING_KEY = 'tm_merchant_onboarding';

/** True when the user has a real store membership (not platform-only). */
export function hasStoreMembership(user: StoreAccessUser): boolean {
  if (!user) return false;
  const role = (user.membershipRole || '').toLowerCase();
  return role === 'owner' || role === 'admin';
}

export function markMerchantOnboarding(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(MERCHANT_ONBOARDING_KEY, '1');
}

export function hasMerchantOnboardingIntent(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(MERCHANT_ONBOARDING_KEY) === '1';
}

export function clearMerchantOnboarding(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(MERCHANT_ONBOARDING_KEY);
}

/** Store setup is for merchants. Signed-in shoppers stay on the storefront. */
export function canAccessOnboarding(user: StoreAccessUser): boolean {
  if (!user) return false;
  if (canManageStore(user) || hasStoreMembership(user) || canManagePlatform(user)) return true;
  return hasMerchantOnboardingIntent();
}

export function isOnboardingPath(path: string): boolean {
  return path === '/onboarding' || path.startsWith('/onboarding/');
}

/**
 * Default destination after *store* login (no explicit redirect query).
 * Platform operators use /platform/login → /platform. Store staff → /admin; shoppers → /.
 */
export function postLoginHref(user: StoreAccessUser): string {
  if (!user) return '/';
  if (canManageStore(user) || hasStoreMembership(user)) return '/admin';
  return '/';
}

/** Keep post-login redirects on this origin, and keep shoppers out of /admin. */
export function safePostLoginRedirect(user: StoreAccessUser, redirect: string | null | undefined): string | null {
  if (!redirect || !redirect.startsWith('/') || redirect.startsWith('//') || redirect.startsWith('/platform')) {
    return null;
  }
  const path = redirect.split('?')[0];
  if ((path === '/admin' || path.startsWith('/admin/')) && !(canManageStore(user) || hasStoreMembership(user))) {
    return null;
  }
  if (isOnboardingPath(path) && !canAccessOnboarding(user)) {
    return null;
  }
  return redirect;
}

export function storeLoginRedirect(path: string): string {
  return `/login?redirect=${encodeURIComponent(path || '/')}`;
}

/** Signed-in shoppers leave store admin; guests go to store login. */
export function unauthorizedStoreAdminHref(isAuthenticated: boolean, path: string): string {
  return isAuthenticated ? '/' : storeLoginRedirect(path);
}

/** Signed-in store users leave the platform console; guests go to platform login. */
export function unauthorizedPlatformHref(isAuthenticated: boolean): string {
  return isAuthenticated ? '/' : '/platform/login';
}

/** Owner invite acceptance should finish store setup. */
export function postInviteAcceptHref(user: StoreAccessUser): string {
  if (!user) return '/';
  const role = (user.membershipRole || '').toLowerCase();
  if (role === 'owner') return '/onboarding';
  if (canManageStore(user) || hasStoreMembership(user)) return '/admin';
  return '/';
}
