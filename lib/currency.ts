/** Display currencies for US / IND / EU / Dubai (UAE). Catalog prices are stored in USD. */

export type CurrencyCode = 'USD' | 'INR' | 'EUR' | 'AED';
export type CurrencyRegion = 'US' | 'IND' | 'EU' | 'DXB';

export type CurrencyRegionOption = {
  region: CurrencyRegion;
  code: CurrencyCode;
  label: string;
  locale: string;
  /** Approximate units of this currency per 1 USD (display FX). */
  rateFromUsd: number;
};

/** Static display rates — good enough for storefront region preview; not live payment FX. */
export const CURRENCY_REGIONS: CurrencyRegionOption[] = [
  { region: 'US', code: 'USD', label: 'US · USD', locale: 'en-US', rateFromUsd: 1 },
  { region: 'IND', code: 'INR', label: 'India · INR', locale: 'en-IN', rateFromUsd: 83.5 },
  { region: 'EU', code: 'EUR', label: 'Europe · EUR', locale: 'de-DE', rateFromUsd: 0.92 },
  // AED is pegged ~3.6725 per USD; Dubai display region.
  { region: 'DXB', code: 'AED', label: 'Dubai · AED', locale: 'en-AE', rateFromUsd: 3.67 },
];

export const DEFAULT_CURRENCY_REGION: CurrencyRegion = 'IND';
export const CURRENCY_STORAGE_KEY = 'storepilot.currencyRegion';

export function paymentCurrencyCode(region: CurrencyRegion = DEFAULT_CURRENCY_REGION): string {
  return getRegionOption(region).code.toLowerCase();
}

export function currencySymbol(region: CurrencyRegion = DEFAULT_CURRENCY_REGION): string {
  const code = getRegionOption(region).code;
  if (code === 'INR') return '₹';
  if (code === 'EUR') return '€';
  if (code === 'AED') return 'AED ';
  return '$';
}

export function isCurrencyRegion(value: string | null | undefined): value is CurrencyRegion {
  return value === 'US' || value === 'IND' || value === 'EU' || value === 'DXB';
}

export function parseCurrencyRegions(raw: string[] | string | null | undefined): CurrencyRegion[] {
  const parts = Array.isArray(raw)
    ? raw
    : String(raw || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
  const parsed = parts.filter(isCurrencyRegion);
  // Empty / invalid → lock to the store default currency
  return parsed.length > 0 ? parsed : [DEFAULT_CURRENCY_REGION];
}

export function getRegionOption(region: CurrencyRegion): CurrencyRegionOption {
  return CURRENCY_REGIONS.find((r) => r.region === region) ?? CURRENCY_REGIONS[0];
}

/** Convert a USD catalog amount into the active display currency. */
export function convertFromUsd(amountUsd: number, region: CurrencyRegion): number {
  const { rateFromUsd } = getRegionOption(region);
  return amountUsd * rateFromUsd;
}

/** Convert a store-currency amount back to the USD catalog amount. */
export function convertToUsd(amountStore: number, region: CurrencyRegion): number {
  const { rateFromUsd } = getRegionOption(region);
  if (!rateFromUsd) return amountStore;
  return amountStore / rateFromUsd;
}

export function catalogUsdToStoreInput(
  amountUsd: number | null | undefined,
  region: CurrencyRegion
): string {
  if (amountUsd == null || Number.isNaN(Number(amountUsd))) return '';
  const value = convertFromUsd(Number(amountUsd), region);
  const digits = getRegionOption(region).code === 'INR' ? 0 : 2;
  return value.toFixed(digits);
}

export function storeInputToCatalogUsd(
  raw: string | number | null | undefined,
  region: CurrencyRegion
): number | undefined {
  if (raw == null || raw === '') return undefined;
  const n = typeof raw === 'number' ? raw : parseFloat(String(raw));
  if (Number.isNaN(n)) return undefined;
  return Math.round(convertToUsd(n, region) * 100) / 100;
}

export function formatMoney(
  amountUsd: number,
  region: CurrencyRegion = DEFAULT_CURRENCY_REGION,
  opts?: { compact?: boolean }
): string {
  const opt = getRegionOption(region);
  const value = convertFromUsd(Number(amountUsd) || 0, region);
  try {
    return new Intl.NumberFormat(opt.locale, {
      style: 'currency',
      currency: opt.code,
      maximumFractionDigits: opt.code === 'INR' ? 0 : 2,
      minimumFractionDigits: opt.code === 'INR' ? 0 : 2,
      notation: opts?.compact ? 'compact' : 'standard',
    }).format(value);
  } catch {
    const symbol =
      opt.code === 'INR' ? '₹' : opt.code === 'EUR' ? '€' : opt.code === 'AED' ? 'AED ' : '$';
    return `${symbol}${value.toFixed(opt.code === 'INR' ? 0 : 2)}`;
  }
}
