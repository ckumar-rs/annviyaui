import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { Layout } from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { AuthWaitSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import apiClient from '@/services/apiClient';
import { notificationService } from '@/services/notificationService';
import { getApiErrorMessage } from '@/lib/apiError';
import { useCurrency } from '@/context/CurrencyContext';

type ReferralMe = { code: string; shareUrl: string; rewardsCount: number };

export default function ReferralPage() {
  const { format } = useCurrency();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<ReferralMe | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push('/login?redirect=' + encodeURIComponent('/referral'));
      return;
    }
    apiClient
      .get<ReferralMe>('/referral/me')
      .then((r) => setData(r.data))
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Could not load referral link')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, router]);

  const copy = async () => {
    if (!data?.shareUrl) return;
    try {
      await navigator.clipboard.writeText(data.shareUrl);
      notificationService.success('Share link copied');
    } catch {
      notificationService.error('Could not copy link');
    }
  };

  return (
    <Layout>
      <SEO title="Refer friends" noindex />
      <div className="mx-auto max-w-lg px-4 py-10">
        <h1 className="font-display text-3xl font-bold text-slate-900">Share & earn</h1>
        <p className="mt-2 text-sm text-slate-600">
          Share your link. When a friend places their first order, you get a {format(10)} credit (min {format(25)} cart).
        </p>
        {loading ? (
          <AuthWaitSkeleton label="Loading referral" />
        ) : data ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your code</p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-wide text-teal-800">{data.code}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Share link</p>
              <p className="mt-1 break-all text-sm text-slate-700">{data.shareUrl}</p>
            </div>
            <button
              type="button"
              onClick={() => void copy()}
              className="touch-manipulation w-full rounded-xl bg-teal-700 py-3 text-sm font-semibold text-white"
            >
              Copy share link
            </button>
            <p className="text-center text-xs text-slate-500">
              Rewards earned: <span className="font-semibold tabular-nums">{data.rewardsCount}</span>
            </p>
          </div>
        ) : null}
      </div>
    </Layout>
  );
}
