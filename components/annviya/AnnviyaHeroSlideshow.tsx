import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const MEDIA = '/brand/annviya-site/media';
const INTERVAL_MS = 6500;

export const HERO_SLIDES = [
  { id: 'field', film: `${MEDIA}/film-field.mp4`, poster: `${MEDIA}/paddy.jpg`, label: 'Paddy field at first light' },
  { id: 'blessing', film: `${MEDIA}/film-blessing.mp4`, poster: `${MEDIA}/blessing.jpg`, label: 'A handful of rice set aside' },
  { id: 'basmati', film: `${MEDIA}/film-basmati.mp4`, poster: `${MEDIA}/biryani.jpg`, label: 'Basmati for guests' },
  { id: 'daily', film: `${MEDIA}/film-daily.mp4`, poster: `${MEDIA}/kitchen.jpg`, label: 'Daily rice in the kitchen' },
  { id: 'natural', film: `${MEDIA}/film-natural.mp4`, poster: `${MEDIA}/natural.jpg`, label: 'Natural wholegrain rice' },
  { id: 'heritage', film: `${MEDIA}/film-heritage.mp4`, poster: `${MEDIA}/heritage.jpg`, label: 'Heritage rice for the recipe' },
  { id: 'select', film: `${MEDIA}/film-select.mp4`, poster: `${MEDIA}/select.jpg`, label: 'Select rice for the gift' },
] as const;

export function AnnviyaHeroSlideshow({ still }: { still: boolean }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [copyEl, setCopyEl] = useState<Element | null>(null);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const touchX = useRef<number | null>(null);
  const resumeTimer = useRef<number>(0);

  const goTo = useCallback((next: number, hold = false) => {
    setIndex((next + HERO_SLIDES.length) % HERO_SLIDES.length);
    if (!hold) return;
    setPaused(true);
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => setPaused(false), 4000);
  }, []);

  useEffect(() => {
    setCopyEl(document.querySelector('.av-hero-copy'));
  }, []);

  useEffect(() => {
    if (still || paused) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % HERO_SLIDES.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused, still, index]);

  useEffect(() => {
    videoRefs.current.forEach((video, slideIndex) => {
      if (!video) return;
      if (!still && slideIndex === index) {
        void video.play().catch(() => undefined);
      } else {
        video.pause();
      }
    });
  }, [index, still]);

  useEffect(() => {
    return () => window.clearTimeout(resumeTimer.current);
  }, []);

  const active = HERO_SLIDES[index];
  const dots = (
    <div className="av-hero-controls">
      <div className="av-hero-dots" role="tablist" aria-label="Hero slides">
        {HERO_SLIDES.map((slide, slideIndex) => (
          <button
            key={slide.id}
            type="button"
            role="tab"
            className={slideIndex === index ? 'is-active' : undefined}
            aria-label={`Show ${slide.label}`}
            aria-selected={slideIndex === index}
            onClick={() => goTo(slideIndex, true)}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div
      className="av-hero-slideshow"
      role="region"
      aria-roledescription="carousel"
      aria-label="Annviya rice"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(event) => {
        touchX.current = event.changedTouches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        const start = touchX.current;
        const end = event.changedTouches[0]?.clientX;
        touchX.current = null;
        if (start == null || end == null) return;
        const delta = end - start;
        if (Math.abs(delta) < 40) return;
        goTo(index + (delta < 0 ? 1 : -1), true);
      }}
    >
      {HERO_SLIDES.map((slide, slideIndex) => {
        const isActive = slideIndex === index;
        return (
          <div
            key={slide.id}
            className={`av-hero-slide${isActive ? ' is-active' : ''}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`${slideIndex + 1} of ${HERO_SLIDES.length}: ${slide.label}`}
            aria-hidden={!isActive}
          >
            {still || slideIndex !== index ? (
              <img
                src={slide.poster}
                alt=""
                className="av-still"
                loading={slideIndex === 0 ? 'eager' : 'lazy'}
                fetchPriority={slideIndex === 0 ? 'high' : 'low'}
              />
            ) : (
              <video
                ref={(node) => {
                  videoRefs.current[slideIndex] = node;
                }}
                className="av-film"
                muted
                loop
                playsInline
                preload="auto"
                poster={slide.poster}
                src={slide.film}
              />
            )}
          </div>
        );
      })}

      <button
        type="button"
        className="av-hero-nav is-prev"
        aria-label="Previous slide"
        onClick={() => goTo(index - 1, true)}
      >
        Prev
      </button>
      <button
        type="button"
        className="av-hero-nav is-next"
        aria-label="Next slide"
        onClick={() => goTo(index + 1, true)}
      >
        Next
      </button>
      {copyEl ? createPortal(dots, copyEl) : dots}
      <p className="av-hero-status" aria-live="polite">
        {active.label}
      </p>
    </div>
  );
}
