import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { AuthWaitSkeleton } from '@/components/skeletons/AppSkeletons';

/**
 * SaaS plan pricing lives on the marketing site, not tenant storefronts.
 */
export default function PricingRedirect() {
  const router = useRouter();

  useEffect(() => {
    void router.replace('/storepilot#plans');
  }, [router]);

  return (
    <AuthWaitSkeleton label="Redirecting" />
  );
}
