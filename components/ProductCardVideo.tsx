import { useEffect, useRef, useState } from 'react';

type Props = {
  src: string;
  poster?: string;
  className?: string;
  /** When false, never autoplay (e.g. list thumbs). Default true for grid cards. */
  autoplay?: boolean;
};

/**
 * Muted loop video for product cards.
 * Autoplay only when ≥45% visible, tab visible, and motion is allowed.
 */
export function ProductCardVideo({
  src,
  poster,
  className = '',
  autoplay = true,
}: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [canMotion, setCanMotion] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setCanMotion(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video || !autoplay || !canMotion) return;

    let visible = false;
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              visible = entry.isIntersecting && entry.intersectionRatio >= 0.45;
              sync();
            },
            { threshold: [0, 0.45, 0.75] }
          )
        : null;

    const sync = () => {
      if (!video) return;
      const play = visible && document.visibilityState === 'visible';
      if (play) {
        void video.play().catch(() => {
          /* autoplay may be blocked — poster remains */
        });
      } else {
        video.pause();
      }
    };

    if (io) io.observe(video);
    else {
      visible = true;
      sync();
    }

    document.addEventListener('visibilitychange', sync);
    return () => {
      io?.disconnect();
      document.removeEventListener('visibilitychange', sync);
      video.pause();
    };
  }, [autoplay, canMotion, src]);

  if (!canMotion || !autoplay) {
    return poster ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={poster} alt="" className={`h-full w-full object-contain p-2 ${className}`} />
    ) : null;
  }

  return (
    <video
      ref={ref}
      className={`h-full w-full object-cover ${className}`}
      src={src}
      poster={poster}
      muted
      playsInline
      loop
      preload="metadata"
      aria-hidden
    />
  );
}
