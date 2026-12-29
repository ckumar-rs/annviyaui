/** Shopify / Cloudinary already CDN-optimize — skip Next `/_next/image` proxy for those. */
export function shouldBypassNextImageOptimizer(src: string): boolean {
  if (!src.startsWith('http://') && !src.startsWith('https://')) {
    return false;
  }
  try {
    const host = new URL(src).hostname.toLowerCase();
    return (
      host === 'cdn.shopify.com' ||
      host.endsWith('.myshopify.com') ||
      host === 'res.cloudinary.com'
    );
  } catch {
    return false;
  }
}
