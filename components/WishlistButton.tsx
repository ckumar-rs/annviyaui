import { useState } from 'react';
import { useWishlist } from '@/hooks/useWishlist';

type Props = {
  product: {
    id: string;
    name: string;
    slug?: string;
    imageUrl?: string;
    images?: string[];
    price: number;
    salePrice?: number | null;
    category?: string;
  };
  className?: string;
  size?: 'sm' | 'md';
};

/** Flipkart/Amazon-style save-for-later heart on cards and PDP. Optimistic fill. */
export function WishlistButton({ product, className = '', size = 'md' }: Props) {
  const { has, toggle } = useWishlist();
  const saved = has(product.id);
  const dim = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  const [pop, setPop] = useState(false);
  const [optimistic, setOptimistic] = useState<boolean | null>(null);

  const filled = optimistic ?? saved;

  return (
    <button
      type="button"
      aria-label={filled ? 'Remove from wishlist' : 'Add to wishlist'}
      aria-pressed={filled}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const next = !filled;
        setOptimistic(next);
        setPop(true);
        window.setTimeout(() => setPop(false), 450);
        toggle({
          id: product.id,
          name: product.name,
          slug: product.slug,
          imageUrl: product.imageUrl || product.images?.[0],
          price: product.price,
          salePrice: product.salePrice,
          category: product.category,
        });
        window.setTimeout(() => setOptimistic(null), 0);
      }}
      className={`${dim} touch-manipulation inline-flex items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-600 shadow-sm backdrop-blur transition-all hover:border-teal-600/40 hover:text-teal-700 active:scale-90 ${
        filled ? 'border-teal-600/50 text-teal-700' : ''
      } ${className}`}
    >
      <svg
        className={`${size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} ${pop ? 'heart-pop' : ''}`}
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
        />
      </svg>
    </button>
  );
}
