import { useEffect, useState } from 'react';
import { storeSettingsService, type StorefrontSettings } from '@/services/storeSettingsService';

/**
 * Shared storefront settings with cache seed so client navigations do not flash
 * “feature off” defaults while the network request is in flight.
 */
export function useStorefrontSettings() {
  const [storefront, setStorefront] = useState<StorefrontSettings | null>(
    () => storeSettingsService.peekStorefront()
  );
  const [ready, setReady] = useState(() => !!storeSettingsService.peekStorefront());
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    storeSettingsService
      .getStorefront()
      .then((s) => {
        if (cancelled) return;
        setStorefront(s);
        setReady(true);
        setError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setStorefront(null);
        setReady(true);
        setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { storefront, ready, error };
}

/** Prefer card when available; otherwise COD — used for checkout radios. */
export function paymentMethodFromStorefront(
  s: StorefrontSettings | null
): 'card' | 'cod' {
  if (s?.cardEnabled) return 'card';
  if (s?.codEnabled) return 'cod';
  return 'card';
}
