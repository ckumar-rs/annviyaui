import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  DEFAULT_CURRENCY_REGION,
  convertFromUsd,
  convertToUsd,
  formatMoney,
  getRegionOption,
  isCurrencyRegion,
  parseCurrencyRegions,
  paymentCurrencyCode,
  type CurrencyCode,
  type CurrencyRegion,
  type CurrencyRegionOption,
} from '@/lib/currency';
import { storeSettingsService } from '@/services/storeSettingsService';

type CurrencyContextValue = {
  region: CurrencyRegion;
  code: CurrencyCode;
  option: CurrencyRegionOption;
  regions: CurrencyRegionOption[];
  /** Format a USD catalog amount in the store currency set by admin. */
  format: (amountUsd: number, opts?: { compact?: boolean }) => string;
  /** Stripe/Razorpay currency code for the admin-selected store currency. */
  paymentCurrency: string;
  convertFromUsd: (amountUsd: number) => number;
  convertToUsd: (amountStore: number) => number;
  /** Store-configured currency (from admin / onboarding). */
  storeDefaultRegion: CurrencyRegion;
  refreshStoreCurrency: () => Promise<void>;
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [region, setRegion] = useState<CurrencyRegion>(DEFAULT_CURRENCY_REGION);
  const [storeDefaultRegion, setStoreDefaultRegion] =
    useState<CurrencyRegion>(DEFAULT_CURRENCY_REGION);

  const applyStoreConfig = useCallback((storeDefault: CurrencyRegion) => {
    setStoreDefaultRegion(storeDefault);
    setRegion(storeDefault);
  }, []);

  const refreshStoreCurrency = useCallback(async () => {
    try {
      const cfg = await storeSettingsService.getCurrency();
      const enabled = parseCurrencyRegions(cfg.enabledRegions);
      const storeDefault = isCurrencyRegion(cfg.defaultRegion)
        ? cfg.defaultRegion
        : enabled[0] ?? DEFAULT_CURRENCY_REGION;
      applyStoreConfig(storeDefault);
    } catch {
      applyStoreConfig(DEFAULT_CURRENCY_REGION);
    }
  }, [applyStoreConfig]);

  useEffect(() => {
    void refreshStoreCurrency();
  }, [refreshStoreCurrency]);

  const option = getRegionOption(region);
  const regions = useMemo(() => [option], [option]);

  const value = useMemo<CurrencyContextValue>(
    () => ({
      region,
      code: option.code,
      option,
      regions,
      format: (amountUsd, opts) => formatMoney(amountUsd, region, opts),
      paymentCurrency: paymentCurrencyCode(region),
      convertFromUsd: (amountUsd) => convertFromUsd(amountUsd, region),
      convertToUsd: (amountStore) => convertToUsd(amountStore, region),
      storeDefaultRegion,
      refreshStoreCurrency,
    }),
    [region, option, regions, storeDefaultRegion, refreshStoreCurrency]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    return {
      region: DEFAULT_CURRENCY_REGION,
      code: getRegionOption(DEFAULT_CURRENCY_REGION).code,
      option: getRegionOption(DEFAULT_CURRENCY_REGION),
      regions: [getRegionOption(DEFAULT_CURRENCY_REGION)],
      format: (amountUsd: number, opts?: { compact?: boolean }) =>
        formatMoney(amountUsd, DEFAULT_CURRENCY_REGION, opts),
      paymentCurrency: paymentCurrencyCode(DEFAULT_CURRENCY_REGION),
      convertFromUsd: (amountUsd: number) => convertFromUsd(amountUsd, DEFAULT_CURRENCY_REGION),
      convertToUsd: (amountStore: number) => convertToUsd(amountStore, DEFAULT_CURRENCY_REGION),
      storeDefaultRegion: DEFAULT_CURRENCY_REGION,
      refreshStoreCurrency: async () => undefined,
    };
  }
  return ctx;
}
