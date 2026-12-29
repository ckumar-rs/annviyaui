/** Storefront free-shipping threshold (USD). Keep in sync with cart / drawer messaging. */
export const FREE_SHIPPING_THRESHOLD_USD = 75;

export function freeShippingRemaining(subtotalUsd: number, threshold = FREE_SHIPPING_THRESHOLD_USD): number {
  return Math.max(0, threshold - Math.max(0, subtotalUsd));
}

export function freeShippingProgress(subtotalUsd: number, threshold = FREE_SHIPPING_THRESHOLD_USD): number {
  if (threshold <= 0) return 100;
  return Math.min(100, (Math.max(0, subtotalUsd) / threshold) * 100);
}
