import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Layout } from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { AuthWaitSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import { authService } from '@/services/authService';
import { notificationService } from '@/services/notificationService';
import { getApiErrorMessage } from '@/lib/apiError';
import { useStoreBrand, brandPageTitle } from '@/context/StoreBrandContext';
import { postInviteAcceptHref } from '@/lib/roleRouting';

export default function AcceptInvitePage() {
  const router = useRouter();
  const { storeName } = useStoreBrand();
  const { user, isAuthenticated, loading: authLoading, setUser } = useAuth();
  const [accepting, setAccepting] = useState(false);
  const [done, setDone] = useState(false);
  const acceptStarted = useRef(false);

  const token = typeof router.query.token === 'string' ? router.query.token : '';

  useEffect(() => {
    if (!router.isReady || authLoading) return;
    if (!token) return;
    if (!isAuthenticated) {
      const dest = `/invite/${encodeURIComponent(token)}`;
      router.replace(`/login?redirect=${encodeURIComponent(dest)}`);
    }
  }, [router.isReady, authLoading, isAuthenticated, token, router]);

  useEffect(() => {
    if (!router.isReady || authLoading || !isAuthenticated || !token || done || acceptStarted.current) return;
    acceptStarted.current = true;

    let cancelled = false;
    (async () => {
      setAccepting(true);
      try {
        const res = await authService.acceptInvite(token);
        if (cancelled) return;
        setUser(res.user);
        setDone(true);
        notificationService.success(
          (res.user.membershipRole || '').toLowerCase() === 'owner'
            ? 'Welcome — finish setting up your store'
            : 'Welcome to the team!'
        );
        router.replace(postInviteAcceptHref(res.user));
      } catch (err) {
        if (cancelled) return;
        notificationService.error(getApiErrorMessage(err, 'Could not accept invite'));
      } finally {
        if (!cancelled) setAccepting(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router.isReady, authLoading, isAuthenticated, token, done, router, setUser]);

  return (
    <>
      <SEO title={brandPageTitle('Accept invite', storeName)} noindex nofollow />
      <Layout>
        <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 py-16 text-center">
          {authLoading || accepting ? (
            <AuthWaitSkeleton label="Accepting your invite" />
          ) : done ? (
            <p className="text-slate-700">Redirecting…</p>
          ) : !isAuthenticated ? (
            <p className="text-slate-600">Redirecting to sign in…</p>
          ) : (
            <div className="space-y-4">
              <p className="text-slate-700">
                Signed in as <span className="font-medium">{user?.email}</span>. The invite must match this email.
              </p>
              <Link href="/" className="text-sm text-teal-700 underline">
                Back to store
              </Link>
            </div>
          )}
        </div>
      </Layout>
    </>
  );
}