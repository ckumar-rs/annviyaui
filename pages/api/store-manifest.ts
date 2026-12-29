import type { NextApiRequest, NextApiResponse } from 'next';
import { getApiBaseUrl } from '@/services/apiBaseUrl';

/** Dynamic PWA manifest — name comes from stores.name via storefront config. */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  let storeName = '';
  try {
    const base = getApiBaseUrl().replace(/\/$/, '');
    const host = req.headers['x-forwarded-host'] || req.headers.host || '';
    const response = await fetch(`${base}/storefront/config`, {
      headers: host ? { Host: String(host).split(',')[0].trim() } : undefined,
    });
    if (response.ok) {
      const data = (await response.json()) as { storeName?: string };
      storeName = (data.storeName || '').trim();
    }
  } catch {
    /* leave empty */
  }

  const name = storeName || 'Store';
  const shortName = name.length > 12 ? name.slice(0, 12) : name;

  res.setHeader('Content-Type', 'application/manifest+json');
  res.setHeader('Cache-Control', 'public, max-age=60');
  res.status(200).json({
    name,
    short_name: shortName,
    description: `Shop the live catalog at ${name}.`,
    start_url: '/',
    display: 'standalone',
    background_color: '#f4f7fa',
    theme_color: '#1a4334',
    orientation: 'portrait-primary',
    icons: [
      { src: '/icons/icon-72x72.png', sizes: '72x72', type: 'image/png', purpose: 'maskable any' },
      { src: '/icons/icon-96x96.png', sizes: '96x96', type: 'image/png', purpose: 'maskable any' },
      { src: '/icons/icon-128x128.png', sizes: '128x128', type: 'image/png', purpose: 'maskable any' },
      { src: '/icons/icon-144x144.png', sizes: '144x144', type: 'image/png', purpose: 'maskable any' },
      { src: '/icons/icon-152x152.png', sizes: '152x152', type: 'image/png', purpose: 'maskable any' },
      { src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable any' },
      { src: '/icons/icon-384x384.png', sizes: '384x384', type: 'image/png', purpose: 'maskable any' },
      { src: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable any' },
    ],
    categories: ['shopping', 'ecommerce'],
    shortcuts: [
      {
        name: 'Products',
        short_name: 'Products',
        description: 'Browse all products',
        url: '/products',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192' }],
      },
      {
        name: 'Cart',
        short_name: 'Cart',
        description: 'View shopping cart',
        url: '/cart',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192' }],
      },
    ],
  });
}
