import type { Product } from '@/services/productService';

type MediaProduct = Pick<Product, 'imageUrl' | 'images' | 'colorImages' | 'videoUrl' | 'modelUrl'>;

export function isVideoUrl(url: string): boolean {
  const u = url.trim().toLowerCase();
  if (!u) return false;
  return /\.(mp4|webm|ogg|mov)(\?|#|$)/i.test(u) || u.includes('/video/');
}

export function isModelUrl(url: string): boolean {
  const u = url.trim().toLowerCase();
  if (!u) return false;
  return /\.(glb|gltf)(\?|#|$)/i.test(u);
}

export function isStillImageUrl(url: string): boolean {
  const u = url.trim();
  return Boolean(u) && !isVideoUrl(u) && !isModelUrl(u);
}

/** Admin gallery editor — unique stills from product payload. */
export function normalizeProductGalleryImages(
  product: Pick<Product, 'imageUrl' | 'images'>
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const add = (url?: string | null) => {
    const trimmed = url?.trim();
    if (!trimmed || seen.has(trimmed)) return;
    if (!isStillImageUrl(trimmed) && (isVideoUrl(trimmed) || isModelUrl(trimmed))) {
      // Keep media URLs in admin gallery so merchants can manage clips/models too
    }
    seen.add(trimmed);
    out.push(trimmed);
  };
  (product.images ?? []).forEach(add);
  add(product.imageUrl);
  return out;
}

/** First usable primary image URL for create/update payloads. */
export function primaryProductImage(images: string[]): string {
  const still = images.map((u) => u?.trim()).find((u) => u && isStillImageUrl(u));
  if (still) return still;
  return images.map((u) => u?.trim()).find(Boolean) || '';
}

function collectRawUrls(product: MediaProduct): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];
  const add = (url?: string | null) => {
    const trimmed = url?.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    urls.push(trimmed);
  };

  add(product.videoUrl);
  add(product.modelUrl);
  (product.images ?? []).forEach(add);
  add(product.imageUrl);
  if (product.colorImages) {
    Object.values(product.colorImages).forEach(add);
  }
  return urls;
}

export function getProductVideos(product: MediaProduct): string[] {
  return collectRawUrls(product).filter(isVideoUrl);
}

export function getProductModels(product: MediaProduct): string[] {
  return collectRawUrls(product).filter(isModelUrl);
}

export function getProductStillImages(product: MediaProduct): string[] {
  return collectRawUrls(product).filter(isStillImageUrl);
}
