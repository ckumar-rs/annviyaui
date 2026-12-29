import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@/context/AuthContext';
import { canManagePlatform, canManageStore } from '@/lib/storeAccess';
import { unauthorizedPlatformHref, unauthorizedStoreAdminHref } from '@/lib/roleRouting';

type Options = {
  /** Require platform Admin (UserRole.Admin). Default: store manager. */
  platformOnly?: boolean;
};

/**
 * Wait for auth hydration before redirecting — prevents /admin/* bounce on hard refresh.
 */
export function useRequireStoreAdmin(options: Options = {}) {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const allowed = options.platformOnly ? canManagePlatform(user) : canManageStore(user);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !allowed) {
      const path = router.asPath || '/admin';
      router.replace(
        options.platformOnly
          ? unauthorizedPlatformHref(isAuthenticated)
          : unauthorizedStoreAdminHref(isAuthenticated, path)
      );
    }
  }, [authLoading, isAuthenticated, allowed, router]);

  return {
    user,
    isAuthenticated,
    authLoading,
    ready: !authLoading && isAuthenticated && allowed,
  };
}
