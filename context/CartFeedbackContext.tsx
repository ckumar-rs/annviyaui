import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useCart } from '@/context/CartContext';

export type CelebrateAddInput = {
  productName: string;
  imageUrl?: string | null;
  quantity?: number;
  /** Element to fly from (button or product image). */
  sourceElement?: HTMLElement | null;
};

type FlyParticle = {
  id: number;
  imageUrl?: string;
  from: DOMRect;
  to: DOMRect;
};

type ChipState = {
  productName: string;
  imageUrl?: string | null;
  quantity: number;
};

type ConfettiBurst = {
  id: number;
  x: number;
  y: number;
};

type CartFeedbackContextType = {
  celebrateAdd: (input: CelebrateAddInput) => void;
};

const CartFeedbackContext = createContext<CartFeedbackContextType | undefined>(undefined);

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function pickCartTarget(): DOMRect | null {
  if (typeof document === 'undefined') return null;
  const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-cart-target]'));
  for (const el of nodes) {
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    if (style.visibility === 'hidden' || style.display === 'none') continue;
    if (rect.width < 2 || rect.height < 2) continue;
    // Prefer targets that are actually on-screen
    if (rect.bottom < 0 || rect.top > window.innerHeight) continue;
    if (rect.right < 0 || rect.left > window.innerWidth) continue;
    return rect;
  }
  // Fallback: last cart target even if off-screen (desktop header while scrolled weirdly)
  const last = nodes[nodes.length - 1];
  return last ? last.getBoundingClientRect() : null;
}

function resolveSourceRect(sourceElement?: HTMLElement | null): DOMRect | null {
  if (!sourceElement || typeof document === 'undefined') return null;

  const card = sourceElement.closest('[data-product-card]');
  const cardImg = card?.querySelector('img');
  if (cardImg) return cardImg.getBoundingClientRect();

  const pdpImg = document.querySelector<HTMLElement>('[data-pdp-gallery] img, [data-pdp-gallery] [data-main-image]');
  if (pdpImg) return pdpImg.getBoundingClientRect();

  return sourceElement.getBoundingClientRect();
}

export function CartFeedbackProvider({ children }: { children: React.ReactNode }) {
  const { openDrawer } = useCart();
  const [mounted, setMounted] = useState(false);
  const [chip, setChip] = useState<ChipState | null>(null);
  const [fly, setFly] = useState<FlyParticle | null>(null);
  const [confetti, setConfetti] = useState<ConfettiBurst | null>(null);
  const chipTimer = useRef<number | null>(null);
  const flyId = useRef(0);
  const confettiId = useRef(0);

  useEffect(() => {
    setMounted(true);
    return () => clearChipTimer();
  }, []);

  const clearChipTimer = () => {
    if (chipTimer.current != null) {
      window.clearTimeout(chipTimer.current);
      chipTimer.current = null;
    }
  };

  const celebrateAdd = useCallback((input: CelebrateAddInput) => {
    const quantity = input.quantity ?? 1;
    setChip({
      productName: input.productName,
      imageUrl: input.imageUrl,
      quantity,
    });
    clearChipTimer();
    chipTimer.current = window.setTimeout(() => setChip(null), 4200);

    if (prefersReducedMotion()) return;

    const from =
      resolveSourceRect(input.sourceElement) ||
      input.sourceElement?.getBoundingClientRect() ||
      null;
    const to = pickCartTarget();

    // Soft sparkle at the add origin — not full-screen confetti spam
    const sparkleAt = from || to;
    if (sparkleAt) {
      confettiId.current += 1;
      setConfetti({
        id: confettiId.current,
        x: sparkleAt.left + sparkleAt.width / 2,
        y: sparkleAt.top + sparkleAt.height * 0.2,
      });
    }

    if (!from || !to) return;

    const imageUrl = (input.imageUrl || '').trim();

    flyId.current += 1;
    setFly({
      id: flyId.current,
      imageUrl,
      from,
      to,
    });
  }, []);

  const value = useMemo(() => ({ celebrateAdd }), [celebrateAdd]);

  return (
    <CartFeedbackContext.Provider value={value}>
      {children}
      {mounted &&
        createPortal(
          <>
            {fly && (
              <FlyToCartParticle
                key={fly.id}
                particle={fly}
                onDone={() => setFly((f) => (f?.id === fly.id ? null : f))}
              />
            )}
            {confetti && (
              <AddConfetti
                key={confetti.id}
                burst={confetti}
                onDone={() => setConfetti((c) => (c?.id === confetti.id ? null : c))}
              />
            )}
            {chip && (
              <AddedToCartChip
                chip={chip}
                onViewBag={() => {
                  clearChipTimer();
                  setChip(null);
                  openDrawer();
                }}
                onDismiss={() => {
                  clearChipTimer();
                  setChip(null);
                }}
              />
            )}
          </>,
          document.body
        )}
    </CartFeedbackContext.Provider>
  );
}

export function useCartFeedback() {
  const ctx = useContext(CartFeedbackContext);
  if (!ctx) {
    throw new Error('useCartFeedback must be used within CartFeedbackProvider');
  }
  return ctx;
}

/** Optional hook when feedback provider may be absent (tests). */
export function useCartFeedbackOptional() {
  return useContext(CartFeedbackContext);
}

const CONFETTI_COLORS = ['#1a4334', '#3d6b56', '#c4a35a', '#ffffff', '#0f241c'];

function AddConfetti({
  burst,
  onDone,
}: {
  burst: ConfettiBurst;
  onDone: () => void;
}) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 620);
    return () => window.clearTimeout(t);
  }, [burst.id, onDone]);

  return (
    <div
      className="atc-confetti pointer-events-none fixed left-0 top-0 z-[99]"
      style={{ transform: `translate3d(${burst.x}px, ${burst.y}px, 0)` }}
      aria-hidden
    >
      {Array.from({ length: 10 }).map((_, i) => {
        const angle = (i / 10) * Math.PI * 2 + 0.2;
        const dist = 28 + (i % 3) * 14;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist - 18;
        return (
          <span
            key={i}
            className="atc-confetti__bit"
            style={{
              background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
              ['--dx' as string]: `${dx}px`,
              ['--dy' as string]: `${dy}px`,
              animationDelay: `${i * 12}ms`,
            }}
          />
        );
      })}
    </div>
  );
}

function FlyToCartParticle({
  particle,
  onDone,
}: {
  particle: FlyParticle;
  onDone: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const size = Math.min(72, Math.max(44, particle.from.width * 0.35));
    const startX = particle.from.left + particle.from.width / 2 - size / 2;
    const startY = particle.from.top + particle.from.height / 2 - size / 2;
    const endX = particle.to.left + particle.to.width / 2 - size / 2;
    const endY = particle.to.top + particle.to.height / 2 - size / 2;

    el.style.width = `${size}px`;
    el.style.height = `${size}px`;
    el.style.transform = `translate3d(${startX}px, ${startY}px, 0) scale(1)`;
    el.style.opacity = '1';

    const raf = requestAnimationFrame(() => {
      el.style.transition =
        'transform 0.72s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.72s cubic-bezier(0.22, 1, 0.36, 1)';
      el.style.transform = `translate3d(${endX}px, ${endY}px, 0) scale(0.28)`;
      el.style.opacity = '0.35';
    });

    const done = () => onDone();
    el.addEventListener('transitionend', done, { once: true });
    const fallback = window.setTimeout(done, 900);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(fallback);
      el.removeEventListener('transitionend', done);
    };
  }, [particle, onDone]);

  return (
    <div
      ref={ref}
      className="fly-to-cart pointer-events-none fixed left-0 top-0 z-[100] overflow-hidden rounded-xl bg-teal-700 shadow-lg ring-2 ring-white/80"
      aria-hidden
    >
      {particle.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={particle.imageUrl} alt="" className="h-full w-full bg-white object-contain p-0.5" />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-white">
          <svg className="h-1/2 w-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
        </span>
      )}
    </div>
  );
}

function AddedToCartChip({
  chip,
  onViewBag,
  onDismiss,
}: {
  chip: ChipState;
  onViewBag: () => void;
  onDismiss: () => void;
}) {
  return (
    <div
      className="added-chip pointer-events-none fixed inset-x-0 z-[90] flex justify-center px-3 md:px-4"
      role="status"
      aria-live="polite"
    >
      <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-teal-800/10 bg-slate-900 px-3 py-2.5 text-white shadow-[0_18px_40px_-18px_rgba(15,23,42,0.65)] md:bottom-auto">
        {chip.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={chip.imageUrl}
            alt=""
            className="h-10 w-10 shrink-0 rounded-xl bg-white object-contain p-0.5 ring-1 ring-white/15"
          />
        ) : (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-sm font-bold">
            ✓
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold tracking-tight">Added to bag</p>
          <p className="truncate text-xs text-white/70">
            {chip.quantity > 1 ? `${chip.quantity}× ` : ''}
            {chip.productName}
          </p>
        </div>
        <button
          type="button"
          onClick={onViewBag}
          className="touch-manipulation shrink-0 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-900 transition active:scale-95"
        >
          View bag
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="touch-manipulation -mr-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
          aria-label="Dismiss"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
