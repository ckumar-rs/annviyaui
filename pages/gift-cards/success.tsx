import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Layout } from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { SuccessPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { useStoreBrand, brandPageTitle } from '@/context/StoreBrandContext';
import { giftCardService } from '@/services/giftCardService';
import { getApiErrorMessage } from '@/lib/apiError';
import { useCurrency } from '@/context/CurrencyContext';

export default function GiftCardSuccessPage() {
  const { storeName } = useStoreBrand();
  const { format } = useCurrency();
  const router = useRouter();
  const sessionId =
    typeof router.query.session_id === 'string' ? router.query.session_id : '';
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    status: string;
    amount: number;
    currency: string;
    code?: string;
    balance?: number;
  } | null>(null);

  useEffect(() => {
    if (!router.isReady) return;
    if (!sessionId) {
      setError('Missing checkout session.');
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const r = await giftCardService.resolvePurchase(sessionId);
        if (!cancelled) setResult(r);
      } catch (err) {
        if (!cancelled) setError(getApiErrorMessage(err, 'Could not confirm purchase'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router.isReady, sessionId]);

  return (
    <>
      <SEO title={brandPageTitle('Gift card purchased', storeName)} noindex />
      <Layout>
        <div className="page-shell max-w-lg py-16 text-center">
          {loading ? (
            <SuccessPageSkeleton />
          ) : error ? (
            <>
              <h1 className="text-2xl font-bold text-slate-900">Almost there</h1>
              <p className="mt-3 text-slate-600">{error}</p>
              <Link href="/gift-cards" className="mt-6 inline-block font-semibold text-teal-800">
                Back to gift cards
              </Link>
            </>
          ) : (
            <>
              <h1 className="font-display text-3xl font-bold text-slate-900">Gift card ready</h1>
              <p className="mt-3 text-slate-600">
                {result?.status === 'Fulfilled'
                  ? 'Payment confirmed. Save your code — it was also emailed when an address was provided.'
                  : `Status: ${result?.status ?? 'Pending'}. If payment just completed, refresh in a moment.`}
              </p>
              {result?.code ? (
                <div className="mt-8 rounded-2xl border border-teal-200 bg-teal-50 px-5 py-4 text-left">
                  <p className="text-xs font-semibold uppercase tracking-wide text-teal-800/80">
                    Code
                  </p>
                  <p className="mt-1 break-all font-mono text-xl font-bold text-teal-950">
                    {result.code}
                  </p>
                  <p className="mt-2 text-sm tabular-nums text-teal-900">
                    Balance {format(result.balance ?? result.amount)}
                  </p>
                </div>
              ) : null}
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link
                  href="/products"
                  className="touch-manipulation rounded-xl bg-button px-5 py-3 text-sm font-semibold text-button-text"
                >
                  Shop now
                </Link>
                <Link
                  href="/gift-cards"
                  className="touch-manipulation rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-800"
                >
                  Buy another
                </Link>
              </div>
            </>
          )}
        </div>
      </Layout>
    </>
  );
}
