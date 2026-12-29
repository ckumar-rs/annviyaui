import Image from 'next/image';
import { useEffect, useState } from 'react';
import { IMAGE_SIZES } from '@/lib/imageSizes';
import { shouldBypassNextImageOptimizer } from '@/lib/productImageSrc';
import type { CSSProperties } from 'react';

const FALLBACK_SRC = '/icons/icon-192x192.png';

function normalizeImageSrc(src?: string | null): string {
  const trimmed = src?.trim();
  if (!trimmed) return FALLBACK_SRC;
  if (trimmed.startsWith('http') || trimmed.startsWith('/')) return trimmed;
  return `/${trimmed}`;
}

type ProductImageProps = {
  src?: string | null;
  alt: string;
  className?: string;
  style?: CSSProperties;
  sizes?: string;
  priority?: boolean;
  fill?: boolean;
  width?: number;
  height?: number;
};

/**
 * Shopify/Cloudinary: native <img> + referrerPolicy=no-referrer.
 * Next/Image + browser Referer from localhost often fails Shopify CDN hotlink checks,
 * which triggered onError → default icon on “In stock now”.
 */
export function ProductImage({
  src,
  alt,
  className = '',
  style,
  sizes,
  priority = false,
  fill = true,
  width,
  height,
}: ProductImageProps) {
  const normalized = normalizeImageSrc(src);
  const [currentSrc, setCurrentSrc] = useState(normalized);
  const useCdnImg = shouldBypassNextImageOptimizer(currentSrc);

  useEffect(() => {
    setCurrentSrc(normalized);
  }, [normalized]);

  const onError = () => {
    setCurrentSrc((prev) => (prev === FALLBACK_SRC ? prev : FALLBACK_SRC));
  };

  if (fill) {
    if (useCdnImg || currentSrc === FALLBACK_SRC) {
      return (
        <span className="absolute inset-0 block overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentSrc}
            alt={alt}
            className={`absolute inset-0 h-full w-full ${className}`.trim()}
            style={style}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={onError}
          />
        </span>
      );
    }

    return (
      <span className="absolute inset-0 block overflow-hidden">
        <Image
          src={currentSrc}
          alt={alt}
          fill
          sizes={sizes ?? IMAGE_SIZES.productCard}
          className={className}
          style={style}
          priority={priority}
          referrerPolicy="no-referrer"
          onError={onError}
        />
      </span>
    );
  }

  if (useCdnImg || currentSrc === FALLBACK_SRC) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={currentSrc}
        alt={alt}
        width={width ?? 80}
        height={height ?? 80}
        className={className}
        style={style}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={onError}
      />
    );
  }

  return (
    <Image
      src={currentSrc}
      alt={alt}
      width={width ?? 80}
      height={height ?? 80}
      sizes={sizes ?? IMAGE_SIZES.cartThumb}
      className={className}
      style={style}
      priority={priority}
      referrerPolicy="no-referrer"
      onError={onError}
    />
  );
}
