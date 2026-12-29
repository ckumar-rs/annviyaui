import type { AppProps } from 'next/app';
import App from 'next/app';
import { useEffect } from 'react';
import Head from 'next/head';
import type { StorefrontConfig } from '@/services/platformService';
import { unregisterServiceWorkersInDev } from '@/lib/devServiceWorker';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { CartFeedbackProvider } from '@/context/CartFeedbackContext';
import { StoreBrandProvider, useStoreBrand } from '@/context/StoreBrandContext';
import { CurrencyProvider } from '@/context/CurrencyContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { InstallPWA } from '@/components/InstallPWA';
import { UpdateAvailable } from '@/components/UpdateAvailable';
import { SEO } from '@/components/SEO';
import { StructuredData } from '@/components/StructuredData';
import { Toaster } from 'react-hot-toast';
/* Cascade layers first, then globals — before astryx-themes (theme CSS) */
import '@/styles/layers.css';
import '@/styles/globals.css';
import '@/styles/annviya-brand.css';

function BrandDocumentMeta() {
  const { storeName } = useStoreBrand();
  const brand = storeName.trim();
  if (!brand) return null;
  return (
    <Head>
      <meta name="application-name" content={brand} />
      <meta name="apple-mobile-web-app-title" content={brand} />
    </Head>
  );
}

type AppPropsWithBrand = AppProps & { initialBrand?: StorefrontConfig | null };

export default function AppRoot({ Component, pageProps, initialBrand = null }: AppPropsWithBrand) {
  useEffect(() => {
    void unregisterServiceWorkersInDev();
  }, []);

  return (
    <>
      <Head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="msapplication-TileColor" content="#1A4334" />
        <meta name="msapplication-tap-highlight" content="no" />
        <meta name="theme-color" content="#1A4334" />

        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/icons/icon-192x192.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/icons/icon-192x192.png" />
        <link rel="manifest" href="/api/store-manifest" />
        <link rel="shortcut icon" href="/favicon.ico" />
      </Head>
      <StoreBrandProvider initialConfig={initialBrand}>
        <BrandDocumentMeta />
        <SEO />
        <StructuredData type="Organization" />
        <StructuredData type="WebSite" />
        <CurrencyProvider>
        <AuthProvider>
          <CartProvider>
            <CartFeedbackProvider>
              <ErrorBoundary>
                <Component {...pageProps} />
              </ErrorBoundary>
              <Toaster
                position="top-right"
                toastOptions={{
                  style: {
                    background: 'rgba(90, 93, 104, 0.95)',
                    backdropFilter: 'blur(12px)',
                    color: '#E9EFF1',
                    border: '1px solid rgba(233, 239, 241, 0.2)',
                    borderRadius: '12px',
                    padding: '16px',
                    boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
                  },
                  success: {
                    iconTheme: {
                      primary: '#f59e0b',
                      secondary: '#E9EFF1',
                    },
                    style: {
                      background: 'rgba(90, 93, 104, 0.95)',
                      backdropFilter: 'blur(12px)',
                      color: '#E9EFF1',
                      border: '1px solid rgba(245, 158, 11, 0.3)',
                    },
                  },
                  error: {
                    iconTheme: {
                      primary: '#ef4444',
                      secondary: '#E9EFF1',
                    },
                    style: {
                      background: 'rgba(90, 93, 104, 0.95)',
                      backdropFilter: 'blur(12px)',
                      color: '#E9EFF1',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                    },
                  },
                  loading: {
                    iconTheme: {
                      primary: '#D2D3DA',
                      secondary: '#5A5D68',
                    },
                  },
                }}
              />
              <InstallPWA />
              <UpdateAvailable />
            </CartFeedbackProvider>
          </CartProvider>
        </AuthProvider>
        </CurrencyProvider>
      </StoreBrandProvider>
    </>
  );
}

function normalizeBrand(raw: Record<string, unknown> | null): StorefrontConfig | null {
  if (!raw) return null;
  const storeName = String(raw.storeName ?? raw.StoreName ?? '').trim();
  if (!storeName) return null;
  return {
    tenantId: String(raw.tenantId ?? raw.TenantId ?? ''),
    storeId: String(raw.storeId ?? raw.StoreId ?? ''),
    storeName,
    logoUrl: (raw.logoUrl ?? raw.LogoUrl) as string | undefined,
    primaryColor: (raw.primaryColor ?? raw.PrimaryColor) as string | undefined,
    secondaryColor: (raw.secondaryColor ?? raw.SecondaryColor) as string | undefined,
    themeId: String(raw.themeId ?? raw.ThemeId ?? ''),
    hostname: (raw.hostname ?? raw.Hostname) as string | undefined,
    whiteLabel: Boolean(raw.whiteLabel ?? raw.WhiteLabel),
    giftCardsEnabled: Boolean(raw.giftCardsEnabled ?? raw.GiftCardsEnabled),
    maintenanceMode: Boolean(raw.maintenanceMode ?? raw.MaintenanceMode),
    platformBanner: (raw.platformBanner ?? raw.PlatformBanner ?? null) as string | null,
  };
}

AppRoot.getInitialProps = async (appContext: Parameters<typeof App.getInitialProps>[0]) => {
  const appProps = await App.getInitialProps(appContext);
  let initialBrand: StorefrontConfig | null = null;
  try {
    const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    const apiBase = rawApiUrl.replace(/\/+$/, '').replace(/\/api$/i, '');
    const response = await fetch(`${apiBase}/api/storefront/config`);
    if (response.ok) {
      initialBrand = normalizeBrand((await response.json()) as Record<string, unknown>);
    }
  } catch {
    initialBrand = null;
  }
  return { ...appProps, initialBrand };
};
