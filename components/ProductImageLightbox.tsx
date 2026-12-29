import { useEffect, useCallback, useState, type CSSProperties } from 'react';
import { ProductImage } from '@/components/ProductImage';
import { IMAGE_SIZES } from '@/lib/imageSizes';

type Props = {
  images: string[];
  index: number;
  alt: string;
  onClose: () => void;
  onIndexChange: (index: number) => void;
  imageStyle?: CSSProperties;
};

/** Fullscreen PDP lightbox with pinch-friendly zoom (click/double-tap). */
export function ProductImageLightbox({
  images,
  index,
  alt,
  onClose,
  onIndexChange,
  imageStyle,
}: Props) {
  const [zoomed, setZoomed] = useState(false);
  const safeIndex = ((index % images.length) + images.length) % images.length;

  const go = useCallback(
    (delta: number) => {
      setZoomed(false);
      onIndexChange((safeIndex + delta + images.length) % images.length);
    },
    [images.length, onIndexChange, safeIndex]
  );

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [go, onClose]);

  if (images.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-slate-950/95" role="dialog" aria-modal aria-label="Product image">
      <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-3 text-white">
        <p className="text-sm tabular-nums text-white/70">
          {safeIndex + 1} / {images.length}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="touch-manipulation rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
          >
            {zoomed ? 'Fit' : 'Zoom'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="touch-manipulation rounded-full p-2 hover:bg-white/10"
            aria-label="Close"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-4">
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-2 z-10 touch-manipulation rounded-full bg-white/10 p-3 text-white backdrop-blur-sm hover:bg-white/20 sm:left-4"
              aria-label="Previous image"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-2 z-10 touch-manipulation rounded-full bg-white/10 p-3 text-white backdrop-blur-sm hover:bg-white/20 sm:right-4"
              aria-label="Next image"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}

        <button
          type="button"
          className={`relative h-full w-full max-w-5xl overflow-auto touch-manipulation ${
            zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
          }`}
          onClick={() => setZoomed((z) => !z)}
          aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
        >
          <div
            className={`relative mx-auto transition-transform duration-300 ${
              zoomed ? 'h-[140%] w-[140%] max-w-none' : 'h-full max-h-[75vh] w-full'
            }`}
          >
            <ProductImage
              src={images[safeIndex]}
              alt={`${alt} — view ${safeIndex + 1}`}
              style={imageStyle}
              sizes={IMAGE_SIZES.productDetail}
              priority
              className="h-full w-full object-contain"
            />
          </div>
        </button>
      </div>

      {images.length > 1 && (
        <div className="flex shrink-0 gap-2 overflow-x-auto px-4 pb-5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {images.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => {
                setZoomed(false);
                onIndexChange(i);
              }}
              className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 touch-manipulation ${
                i === safeIndex ? 'border-teal-400' : 'border-white/20 opacity-70 hover:opacity-100'
              }`}
              aria-label={`Lightbox image ${i + 1}`}
            >
              <ProductImage
                src={src}
                alt=""
                sizes="56px"
                className="object-contain p-0.5"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
