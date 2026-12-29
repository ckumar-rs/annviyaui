/** Which product surface the current browser session is signed into. */
export type AuthSurface = 'store' | 'platform';

const KEY = 'storepilot:authSurface';

export function getAuthSurface(): AuthSurface | null {
  if (typeof window === 'undefined') return null;
  const v = sessionStorage.getItem(KEY);
  return v === 'store' || v === 'platform' ? v : null;
}

export function setAuthSurface(surface: AuthSurface): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(KEY, surface);
}

export function clearAuthSurface(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(KEY);
}
