import { useEffect, useState, useSyncExternalStore } from 'react';
import { storeSettingsService, type SalesTaxSettings } from '@/services/storeSettingsService';

const DEFAULT_RATE = 0.1;
const CACHE_TTL_MS = 5 * 60 * 1000;

type TaxCache = {
  rate: number;
  loaded: boolean;
  fetchedAt: number;
  promise: Promise<number> | null;
  listeners: Set<() => void>;
};

const cache: TaxCache = {
  rate: DEFAULT_RATE,
  loaded: false,
  fetchedAt: 0,
  promise: null,
  listeners: new Set(),
};

function emit() {
  cache.listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  cache.listeners.add(listener);
  return () => {
    cache.listeners.delete(listener);
  };
}

function getSnapshot() {
  return cache;
}

/** One network round-trip shared by every PriceWithTaxNote / product card. */
function ensureSalesTaxLoaded(): Promise<number> {
  const fresh = cache.loaded && Date.now() - cache.fetchedAt < CACHE_TTL_MS;
  if (fresh) {
    return Promise.resolve(cache.rate);
  }

  if (cache.promise) {
    return cache.promise;
  }

  cache.promise = storeSettingsService
    .getSalesTax()
    .then((settings: SalesTaxSettings) => {
      cache.rate = settings.salesTaxRate;
      cache.loaded = true;
      cache.fetchedAt = Date.now();
      cache.promise = null;
      emit();
      return cache.rate;
    })
    .catch(() => {
      cache.rate = DEFAULT_RATE;
      cache.loaded = true;
      cache.fetchedAt = Date.now();
      cache.promise = null;
      emit();
      return cache.rate;
    });

  return cache.promise;
}

/** Call after admin updates sales tax so storefront picks up the new rate. */
export function invalidateSalesTaxRateCache() {
  cache.loaded = false;
  cache.fetchedAt = 0;
  cache.promise = null;
  emit();
}

export function useSalesTaxRate() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    void ensureSalesTaxLoaded();
  }, []);

  return {
    rate: snap.rate,
    percent: Math.round(snap.rate * 1000) / 10,
    loaded: snap.loaded,
  };
}

export function estimateTax(amount: number, rate: number): number {
  return Math.round(amount * rate * 100) / 100;
}
