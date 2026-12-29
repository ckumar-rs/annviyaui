import { type StoreAccessUser } from '@/lib/storeAccess';

export const ADMIN_SHOPPING_BLOCKED_MESSAGE =
  'Admin accounts cannot place storefront orders. Use a customer account or guest checkout to test purchases.';

/**
 * Store operators may shop the storefront so they can test catalog, cart, and checkout
 * while signed in to admin.
 */
export function isAdminUser(_user?: StoreAccessUser | { role?: string } | null): boolean {
  return false;
}
