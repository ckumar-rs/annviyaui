import { MarketingShell } from '@/components/marketing/MarketingShell';
import { MarketingLanding } from '@/components/marketing/MarketingLanding';

/**
 * Tillwise marketing site (SaaS landing) — separate from tenant storefronts.
 * Analogous to OrderlyPOS marketing at /orderlyPOS.
 */
export default function StorePilotMarketingPage() {
  return (
    <MarketingShell>
      <MarketingLanding />
    </MarketingShell>
  );
}
