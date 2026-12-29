const { withSentryConfig } = require('@sentry/nextjs');

const isProd = process.env.NODE_ENV === 'production';

const withPWA = require('next-pwa')({
  dest: 'public',
  register: isProd,
  skipWaiting: true,
  disable: !isProd,
  fallbacks: {
    document: '/offline',
  },
  // Next 15 writes this file under .next but does not serve it; a 404 aborts SW install.
  buildExcludes: [/dynamic-css-manifest\.json$/],
  runtimeCaching: [
    {
      urlPattern: ({ request }) => request.mode === 'navigate',
      handler: 'NetworkFirst',
      options: {
        cacheName: 'pages',
        networkTimeoutSeconds: 10,
      },
    },
    {
      urlPattern: /^\/(?:api|_next|static)\/.*/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'offlineCache',
        expiration: {
          maxEntries: 200,
        },
      },
    },
  ],
});

const DEFAULT_API_BASE = 'http://localhost:5000';

function resolveApiBaseUrl(raw) {
  // Pull the first real http(s) URL out of the value so leading tabs/newlines
  // (common when pasting into Vercel env UI) cannot break Next rewrites.
  const match = String(raw || '').match(/https?:\/\/[^\s\u0000-\u001F"'<>\\]+/i);
  const candidate = (match ? match[0] : DEFAULT_API_BASE)
    .replace(/\/+$/, '')
    .replace(/\/api$/i, '');

  if (!/^https?:\/\//i.test(candidate)) {
    return DEFAULT_API_BASE;
  }

  return candidate;
}

const apiBaseUrl = resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL);

/** Browser uses same-origin `/api`; include local HTTPS port if ASP.NET redirects HTTP→HTTPS in dev. */
function cspConnectSrc() {
  const parts = [
    "'self'",
    'https://api.stripe.com',
    'https://*.sentry.io',
    'https://*.ingest.sentry.io',
    'https://www.google.com/recaptcha/',
  ];
  const isLocalApi = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(apiBaseUrl);
  if (isLocalApi) {
    parts.push(apiBaseUrl, 'https://localhost:59400', 'https://127.0.0.1:59400');
  } else if (apiBaseUrl) {
    parts.push(apiBaseUrl);
  }
  // Browser may call Render directly (see apiClient baseURL).
  parts.push(DEFAULT_API_BASE);
  return parts.join(' ');
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  env: {
    // Fallbacks so production builds still work if Vercel env was set after deploy / wrong env scope.
    NEXT_PUBLIC_API_URL: apiBaseUrl,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '',
    NEXT_PUBLIC_APP_VERSION: process.env.npm_package_version || '1.0.0',
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3002',
  },
  images: {
    // Dev + prod: keep optimized local cache longer so remounts don't re-hit the optimizer.
    minimumCacheTTL: 60 * 60 * 24 * 7,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.shopify.com',
      },
      {
        protocol: 'https',
        hostname: '**.myshopify.com',
      },
      {
        protocol: 'https',
        hostname: 'horecadisposable.in',
      },
      {
        protocol: 'https',
        hostname: 'horecadisposable.com',
      },
      {
        protocol: 'https',
        hostname: 'www.onlin.in',
      },
      {
        protocol: 'https',
        hostname: 'onlin.in',
      },
    ],
  },
  async rewrites() {
    // Use sanitized apiBaseUrl (strips tabs/newlines). Defaults to Render; override via NEXT_PUBLIC_API_URL for local.
    return [
      {
        source: '/api/:path*',
        destination: `${apiBaseUrl}/api/:path*`,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/product/:id',
        destination: '/products/:id',
        permanent: true,
      },
      {
        source: '/collection',
        destination: '/collections',
        permanent: true,
      },
    ];
  },
  async headers() {
    const headers = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-XSS-Protection', value: '1; mode=block' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      // microphone=(self): header/help voice; camera=(self): help photo capture
      { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=(self)' },
      {
        key: 'Content-Security-Policy',
        value: [
          "default-src 'self'",
          "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://js.stripe.com https://*.sentry.io https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/ https://accounts.google.com https://appleid.cdn-apple.com",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "img-src 'self' data: blob: https://res.cloudinary.com https://images.unsplash.com https://cdn.shopify.com https://*.myshopify.com https://*.stripe.com https://www.gstatic.com/recaptcha/",
          "font-src 'self' https://fonts.gstatic.com",
          `connect-src ${cspConnectSrc()} https://accounts.google.com https://appleid.apple.com`,
          "frame-src 'self' https://js.stripe.com https://hooks.stripe.com https://www.google.com/recaptcha/ https://recaptcha.google.com/ https://accounts.google.com https://appleid.apple.com",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self' https://accounts.google.com https://appleid.apple.com",
        ].join('; '),
      },
    ];
    if (isProd) {
      headers.splice(5, 0, {
        key: 'Strict-Transport-Security',
        value: 'max-age=63072000; includeSubDomains; preload',
      });
    }
    return [{ source: '/(.*)', headers }];
  },
};

const sentryWebpackPluginOptions = {
  silent: true,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  widenClientFileUpload: true,
  hideSourceMaps: true,
  disableServerWebpackPlugin: false,
  disableClientWebpackPlugin: false,
};

module.exports = withSentryConfig(
  withPWA(nextConfig),
  sentryWebpackPluginOptions
);

