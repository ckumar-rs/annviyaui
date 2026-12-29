const DEFAULT_SITE_URL = 'http://localhost:3002';

export function getSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).trim();
  return raw.replace(/\/+$/, '') || DEFAULT_SITE_URL;
}

export function absoluteUrl(path = '/'): string {
  const siteUrl = getSiteUrl();
  if (!path) return siteUrl;
  if (/^https?:\/\//i.test(path)) return path;
  return `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

export function canonicalPath(asPath: string): string {
  const withoutHash = (asPath || '/').split('#')[0] || '/';
  const [pathname, query = ''] = withoutHash.split('?');
  const cleanPath = pathname || '/';
  if (!query) return cleanPath === '' ? '/' : cleanPath;

  const params = new URLSearchParams(query);
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'].forEach(
    (key) => params.delete(key)
  );
  const kept = params.toString();
  return kept ? `${cleanPath}?${kept}` : cleanPath;
}
