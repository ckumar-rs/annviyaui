import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { Layout } from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { AuthWaitSkeleton } from '@/components/skeletons/AppSkeletons';

const REF_COOKIE = 'storepilot_ref';

/** Capture referral code into a cookie, then send shopper to home/register. */
export default function ReferralLandingPage() {
  const router = useRouter();
  const code = typeof router.query.code === 'string' ? router.query.code.trim().toUpperCase() : '';

  useEffect(() => {
    if (!router.isReady) return;
    if (code.length >= 4) {
      document.cookie = `${REF_COOKIE}=${encodeURIComponent(code)};path=/;max-age=${60 * 60 * 24 * 30};samesite=lax`;
    }
    router.replace(code ? `/register?ref=${encodeURIComponent(code)}` : '/');
  }, [router, code]);

  return (
    <Layout>
      <SEO title="Referral" noindex />
      <AuthWaitSkeleton label="Opening referral" />
    </Layout>
  );
}

export function readReferralCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${REF_COOKIE}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}
