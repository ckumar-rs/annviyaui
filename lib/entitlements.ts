import type { FeatureCatalogItem, PlanEntitlement } from '@/services/billingService';

const LIMIT_KEYS = new Set([
  'max_products',
  'max_themes',
  'custom_domain',
  'extra_seats',
  'sms_credits',
]);

export function humanizeFeatureKey(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

export function entitlementKind(
  e: Pick<PlanEntitlement, 'featureKey' | 'kind' | 'limitValue'>,
  catalog?: FeatureCatalogItem[] | null
): 'boolean' | 'limit' {
  const fromEnt = (e.kind || '').toLowerCase();
  if (fromEnt === 'limit' || fromEnt === 'boolean') return fromEnt;
  const fromCatalog = catalog?.find((c) => c.featureKey === e.featureKey)?.kind?.toLowerCase();
  if (fromCatalog === 'limit' || fromCatalog === 'boolean') return fromCatalog;
  return LIMIT_KEYS.has(e.featureKey) ? 'limit' : 'boolean';
}

export function entitlementLabel(
  e: Pick<PlanEntitlement, 'featureKey' | 'label'>,
  catalog?: FeatureCatalogItem[] | null
): string {
  if (e.label?.trim()) return e.label.trim();
  const fromCatalog = catalog?.find((c) => c.featureKey === e.featureKey)?.label?.trim();
  if (fromCatalog) return fromCatalog;
  return humanizeFeatureKey(e.featureKey);
}

/** Sort catalog order when present; otherwise keep stable key order. */
export function sortEntitlements<T extends PlanEntitlement>(ents: T[]): T[] {
  return [...ents].sort((a, b) => {
    const ao = a.sortOrder ?? 999;
    const bo = b.sortOrder ?? 999;
    if (ao !== bo) return ao - bo;
    return entitlementLabel(a).localeCompare(entitlementLabel(b));
  });
}

/**
 * Value half only: Included / Not included / Unlimited / 250 / 12 / 250
 */
export function formatEntitlementValue(
  e: PlanEntitlement,
  catalog?: FeatureCatalogItem[] | null
): string {
  if (!e.isEnabled) return 'Not included';
  const kind = entitlementKind(e, catalog);
  if (kind === 'boolean') return 'Included';
  if (e.limitValue == null) {
    return e.used != null ? `${e.used} / Unlimited` : 'Unlimited';
  }
  if (e.used != null) return `${e.used} / ${e.limitValue}`;
  return String(e.limitValue);
}

/** True when a limit entitlement is over its plan cap. */
export function isEntitlementOverLimit(e: PlanEntitlement): boolean {
  if (!e.isEnabled) return false;
  if (e.limitValue == null || e.used == null) return false;
  return e.used > e.limitValue;
}

/** Full line for lists: "Max products — 12 / 250" */
export function formatEntitlementLine(
  e: PlanEntitlement,
  catalog?: FeatureCatalogItem[] | null
): string {
  return `${entitlementLabel(e, catalog)} — ${formatEntitlementValue(e, catalog)}`;
}

/** Pricing / marketing bullet for enabled features. */
export function formatEntitlementBullet(
  e: PlanEntitlement,
  catalog?: FeatureCatalogItem[] | null
): string {
  const label = entitlementLabel(e, catalog);
  if (!e.isEnabled) return `${label} — Not included`;
  const kind = entitlementKind(e, catalog);
  if (kind === 'boolean') return label;
  if (e.limitValue == null) return `${label} — Unlimited`;
  return `${label} — up to ${e.limitValue}`;
}

/** Compact chip for platform plan cards. */
export function formatEntitlementChip(
  e: PlanEntitlement,
  catalog?: FeatureCatalogItem[] | null
): string {
  const label = entitlementLabel(e, catalog);
  if (!e.isEnabled) return `${label}: not included`;
  const kind = entitlementKind(e, catalog);
  if (kind === 'boolean') return label;
  if (e.limitValue == null) return `${label}: unlimited`;
  return `${label}: ${e.limitValue}`;
}
