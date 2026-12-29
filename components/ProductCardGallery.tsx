import { useEffect, useMemo, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { Product } from '@/services/productService';
import {
  getDetailGalleryImages,
  getProductGalleryImages,
  resolveProductImageStyle,
} from '@/services/productCustomizationService';
import { ProductImage } from '@/components/ProductImage';
import { ProductImageLightbox } from '@/components/ProductImageLightbox';
import { ProductCardVideo } from '@/components/ProductCardVideo';
import { getProductVideos } from '@/lib/productMedia';
import { IMAGE_SIZES } from '@/lib/imageSizes';

interface ProductCardGalleryProps {
  product: Pick<
    Product,
    'id' | 'name' | 'imageUrl' | 'images' | 'colorImages' | 'imageObjectPosition' | 'videoUrl' | 'modelUrl'
  >;
  compact?: boolean;
  variant?: 'grid' | 'list' | 'detail';
  showDots?: boolean;
  activeImageUrl?: string;
  /** When set on the PDP, slideshow excludes other colors' photos. */
  selectedColor?: string;
}

export const ProductCardGallery: React.FC<ProductCardGalleryProps> = ({
  product,
  compact = false,
  variant = 'grid',
  showDots = true,
  activeImageUrl,
  selectedColor,
}) => {
  const images = useMemo(() => {
    if (variant === 'detail') {
      return getDetailGalleryImages(product, selectedColor);
    }
    return getProductGalleryImages(product);
  }, [product, variant, selectedColor]);
  const videos = useMemo(() => getProductVideos(product), [product]);
  const cardVideo = variant === 'grid' ? videos[0] : undefined;
  const [index, setIndex] = useState(0);
  /** Grid: idle until hover — avoids every card auto-cycling images in the background. */
  const [paused, setPaused] = useState(true);
  const [hovering, setHovering] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  /** Desktop hover-zoom lens (PDP only). */
  const [hoverZoom, setHoverZoom] = useState<{ x: number; y: number } | null>(null);
  /** Once the shopper picks a slide/thumb, stop forcing activeImageUrl (color display). */
  const [userPickedSlide, setUserPickedSlide] = useState(false);
  const imageStyle = resolveProductImageStyle(product.imageObjectPosition);
  const hasMultiple = images.length > 1;
  const isDetail = variant === 'detail';
  const hasColorVariants =
    isDetail && Boolean(selectedColor && product.colorImages && Object.keys(product.colorImages).length > 0);

  const visibleIndex = useMemo(() => {
    if (!userPickedSlide && isDetail && activeImageUrl?.trim()) {
      const target = activeImageUrl.trim();
      const match = images.findIndex((src) => src.trim() === target);
      if (match >= 0) return match;
    }
    return index;
  }, [isDetail, activeImageUrl, images, index, userPickedSlide]);

  useEffect(() => {
    setIndex(0);
    setUserPickedSlide(false);
  }, [product.id, selectedColor]);

  useEffect(() => {
    if (userPickedSlide || !activeImageUrl?.trim()) return;
    const target = activeImageUrl.trim();
    const matchIndex = images.findIndex((src) => src.trim() === target);
    if (matchIndex >= 0) setIndex(matchIndex);
  }, [activeImageUrl, images, userPickedSlide]);

  useEffect(() => {
    // Autoplay only while hovering a multi-image grid card (not PDP / not idle)
    if (!hasMultiple || paused || isDetail || hasColorVariants || !hovering) return;

    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % images.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [hasMultiple, hasColorVariants, images.length, paused, product.id, isDetail, hovering]);

  const goTo = (nextIndex: number, event?: React.MouseEvent) => {
    event?.preventDefault();
    event?.stopPropagation();
    setUserPickedSlide(true);
    setIndex((nextIndex + images.length) % images.length);
    setPaused(true);
  };

  const onHoverMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!isDetail) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setHoverZoom({ x, y });
  };

  const heightClass =
    variant === 'detail'
      ? 'aspect-square w-full max-h-[min(520px,85vw)]'
      : variant === 'list'
        ? 'h-28 w-28'
        : compact
          ? 'aspect-square w-full'
          : 'aspect-[4/5] w-full';

  const imageFitClass =
    variant === 'detail' ? 'object-contain p-4' : 'object-contain p-2 sm:p-3';
  const imageSizes =
    variant === 'detail'
      ? IMAGE_SIZES.productDetail
      : variant === 'list'
        ? IMAGE_SIZES.productListThumb
        : compact
          ? IMAGE_SIZES.productCardCompact
          : IMAGE_SIZES.productCard;

  return (
    <div className={isDetail ? 'space-y-3' : undefined}>
      <div
        className={`relative w-full overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200/80 ${
          isDetail ? 'rounded-2xl border border-slate-200' : ''
        } ${heightClass}`}
        onMouseEnter={() => {
          setHovering(true);
          // Resume slideshow on hover for grid; PDP stays manual
          if (!isDetail) setPaused(false);
        }}
        onMouseLeave={() => {
          setHovering(false);
          setPaused(true);
          setHoverZoom(null);
        }}
        onMouseMove={onHoverMove}
      >
        {cardVideo ? (
          <ProductCardVideo
            src={cardVideo}
            poster={images[0]}
            className="absolute inset-0"
            autoplay
          />
        ) : isDetail ? (
          // PDP: keep stacked frames for crossfade (usually few slides)
          images.map((src, imageIndex) => (
            <ProductImage
              key={`${src}-${imageIndex}`}
              src={src}
              alt={hasMultiple ? `${product.name} — view ${imageIndex + 1}` : product.name}
              style={imageStyle}
              sizes={imageSizes}
              priority={imageIndex === 0}
              className={`absolute inset-0 h-full w-full ${imageFitClass} transition-opacity duration-700 ${
                imageIndex === visibleIndex ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))
        ) : (
          // Grid/list: mount only active (+ next) so we don't fire /_next/image for every slide
          <>
            <ProductImage
              key={`active-${images[visibleIndex]}`}
              src={images[visibleIndex]}
              alt={product.name}
              style={imageStyle}
              sizes={imageSizes}
              className={`absolute inset-0 h-full w-full ${imageFitClass} origin-center transition-transform duration-500 ease-out group-hover:scale-[1.02]`}
            />
          </>
        )}

        {isDetail && hoverZoom && images[visibleIndex] && (
          <div
            className="pointer-events-none absolute inset-0 z-[4] hidden bg-white md:block"
            style={{
              backgroundImage: `url(${JSON.stringify(images[visibleIndex])})`,
              backgroundPosition: `${hoverZoom.x}% ${hoverZoom.y}%`,
              backgroundSize: '220%',
              backgroundRepeat: 'no-repeat',
            }}
            aria-hidden
          />
        )}

        {isDetail && (
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="absolute inset-0 z-[5] cursor-zoom-in touch-manipulation"
            aria-label="Open image zoom"
          />
        )}

        {cardVideo && (
          <span className="pointer-events-none absolute left-2 top-2 z-10 rounded-full bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
            Video
          </span>
        )}

        {hasMultiple && !cardVideo && (
          <span className="pointer-events-none absolute right-2 top-2 z-10 rounded-full bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-white backdrop-blur-sm">
            {visibleIndex + 1}/{images.length}
          </span>
        )}

        {isDetail && (
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="absolute bottom-3 right-3 z-20 touch-manipulation inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-md ring-1 ring-slate-200/80"
          >
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7"
              />
            </svg>
            Zoom
          </button>
        )}

        {hasMultiple && !cardVideo && (variant === 'grid' || isDetail) && (
          <>
            <button
              type="button"
              onClick={(e) => goTo(visibleIndex - 1, e)}
              aria-label="Previous image"
              className="absolute left-1 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white opacity-100 transition-opacity hover:bg-black/75 touch-manipulation sm:p-1 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={(e) => goTo(visibleIndex + 1, e)}
              aria-label="Next image"
              className="absolute right-1 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white opacity-100 transition-opacity hover:bg-black/75 touch-manipulation sm:p-1 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}

        {!isDetail && (
          <div className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/10" />
        )}

        {hasMultiple && showDots && !isDetail && (
          <div className="absolute bottom-2 left-0 right-0 z-10 flex justify-center gap-1">
            {images.map((_, dotIndex) => (
              <button
                key={dotIndex}
                type="button"
                aria-label={`Show image ${dotIndex + 1}`}
                onClick={(e) => goTo(dotIndex, e)}
                className={`-m-1 rounded-full p-1 transition-all touch-manipulation ${
                  dotIndex === visibleIndex
                    ? compact
                      ? 'h-1 w-3 bg-white'
                      : 'h-1.5 w-3.5 bg-white'
                    : compact
                      ? 'h-1 w-1 bg-white/40 hover:bg-white/70'
                      : 'h-1.5 w-1.5 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {isDetail && hasMultiple && (
        <div className="flex gap-2 overflow-x-auto overscroll-x-contain px-0.5 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {images.map((src, thumbIndex) => (
            <button
              key={`${src}-thumb-${thumbIndex}`}
              type="button"
              onClick={() => {
                setUserPickedSlide(true);
                setIndex(thumbIndex);
                setPaused(true);
              }}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 touch-manipulation transition-all sm:h-[4.5rem] sm:w-[4.5rem] ${
                thumbIndex === visibleIndex
                  ? 'border-teal-700 shadow-sm'
                  : 'border-slate-200 opacity-80 hover:opacity-100'
              }`}
              aria-label={`Gallery image ${thumbIndex + 1}`}
              aria-current={thumbIndex === visibleIndex}
            >
              <ProductImage
                src={src}
                alt=""
                style={imageStyle}
                sizes="72px"
                className="object-contain p-1"
              />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && (
        <ProductImageLightbox
          images={images}
          index={visibleIndex}
          alt={product.name}
          imageStyle={imageStyle}
          onClose={() => setLightboxOpen(false)}
          onIndexChange={(i) => {
            setUserPickedSlide(true);
            setIndex(i);
            setPaused(true);
          }}
        />
      )}
    </div>
  );
};
