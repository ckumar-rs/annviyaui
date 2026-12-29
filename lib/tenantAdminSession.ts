/** Platform-admin tenant impersonation for store admin APIs (DB-scoped via X-Tenant-Id). */

const KEY = 'sp_impersonate_tenant';
const NAME_KEY = 'sp_impersonate_tenant_name';
const EXPIRES_KEY = 'sp_impersonate_expires';

export type Impersonation = {
  tenantId: string;
  tenantName: string;
  expiresAt?: string;
};

export function getImpersonation(): Impersonation | null {
  if (typeof window === 'undefined') return null;
  const tenantId = sessionStorage.getItem(KEY)?.trim();
  if (!tenantId) return null;

  const expiresRaw = sessionStorage.getItem(EXPIRES_KEY);
  if (expiresRaw) {
    const expiresMs = Date.parse(expiresRaw);
    if (!Number.isNaN(expiresMs) && Date.now() > expiresMs) {
      clearImpersonation();
      return null;
    }
  }

  const tenantName = sessionStorage.getItem(NAME_KEY)?.trim() || tenantId;
  return { tenantId, tenantName, expiresAt: expiresRaw || undefined };
}

export function setImpersonation(tenantId: string, tenantName: string, expiresAt: string): void {
  sessionStorage.setItem(KEY, tenantId);
  sessionStorage.setItem(NAME_KEY, tenantName);
  sessionStorage.setItem(EXPIRES_KEY, expiresAt);
}

export function clearImpersonation(): void {
  sessionStorage.removeItem(KEY);
  sessionStorage.removeItem(NAME_KEY);
  sessionStorage.removeItem(EXPIRES_KEY);
}

export function impersonationMinutesRemaining(): number | null {
  const session = getImpersonation();
  if (!session?.expiresAt) return null;
  const ms = Date.parse(session.expiresAt) - Date.now();
  if (Number.isNaN(ms) || ms <= 0) return 0;
  return Math.ceil(ms / 60000);
}
