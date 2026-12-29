import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { platformService, type StorefrontConfig } from '@/services/platformService';

/** UI-only platform brand (no backend rename yet). */
export const PLATFORM_DISPLAY_NAME = 'Tillwise';

/** Map legacy StorePilot (or empty) to Tillwise for header/logo/footer text. */
export function displayStoreName(raw?: string | null): string {
  const n = (raw || '').trim();
  if (!n) return PLATFORM_DISPLAY_NAME;
  // Seed/DB still has "StorePilot" / "StorePilot Store" — UI-only remap
  if (/store\s*pilot/i.test(n)) return PLATFORM_DISPLAY_NAME;
  return n;
}

type StoreBrandContextValue = {
  config: StorefrontConfig | null;
  loading: boolean;
  /** Display name for UI (Tillwise when unset or legacy StorePilot). */
  storeName: string;
  logoUrl?: string;
  refresh: () => Promise<void>;
};

const StoreBrandContext = createContext<StoreBrandContextValue>({
  config: null,
  loading: true,
  storeName: PLATFORM_DISPLAY_NAME,
  refresh: async () => {},
});

function applyBrandColors(cfg: StorefrontConfig) {
  if (typeof document === 'undefined') return;
  const hexToRgb = (hex: string): string | null => {
    const raw = hex.trim().replace('#', '');
    const full =
      raw.length === 3
        ? raw
            .split('')
            .map((c) => c + c)
            .join('')
        : raw;
    if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
    const n = parseInt(full, 16);
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
  };

  const root = document.documentElement;
  const primaryRgb = cfg.primaryColor ? hexToRgb(cfg.primaryColor) : null;
  const secondaryRgb = cfg.secondaryColor ? hexToRgb(cfg.secondaryColor) : null;
  if (primaryRgb) {
    root.style.setProperty('--color-button', primaryRgb);
    root.style.setProperty('--color-link', primaryRgb);
    root.style.setProperty('--color-badge-border', primaryRgb);
    root.style.setProperty('--color-red', primaryRgb);
  }
  if (secondaryRgb) {
    root.style.setProperty('--color-secondary-button', secondaryRgb);
    root.style.setProperty('--color-grey', secondaryRgb);
  }
}

export function StoreBrandProvider({
  children,
  initialConfig = null,
}: {
  children: React.ReactNode;
  initialConfig?: StorefrontConfig | null;
}) {
  const [config, setConfig] = useState<StorefrontConfig | null>(initialConfig);
  const [loading, setLoading] = useState(!initialConfig);

  const refresh = async () => {
    try {
      const cfg = await platformService.getStorefrontConfig();
      setConfig(cfg);
      applyBrandColors(cfg);
    } catch {
      setConfig(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const value = useMemo<StoreBrandContextValue>(
    () => ({
      config,
      loading,
      storeName: displayStoreName(config?.storeName),
      logoUrl: config?.logoUrl,
      refresh,
    }),
    [config, loading]
  );

  return <StoreBrandContext.Provider value={value}>{children}</StoreBrandContext.Provider>;
}

export function useStoreBrand() {
  return useContext(StoreBrandContext);
}

/** Page title: "Checkout — Acme" using the store name from DB. */
export function brandPageTitle(page: string, storeName: string): string {
  const brand = storeName.trim();
  return brand ? `${page} — ${brand}` : page;
}
