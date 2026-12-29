import { useCallback, useEffect, useState } from 'react';
import {
  getWishlist,
  isInWishlist,
  toggleWishlist,
  wishlistCount,
  type WishlistEntry,
} from '@/lib/wishlist';

export function useWishlist() {
  const [count, setCount] = useState(0);
  const [ids, setIds] = useState<Set<string>>(new Set());

  const refresh = useCallback(() => {
    const list = getWishlist();
    setCount(list.length);
    setIds(new Set(list.map((e) => e.id)));
  }, []);

  useEffect(() => {
    refresh();
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'storepilot:wishlist') refresh();
    };
    const onCustom = () => refresh();
    window.addEventListener('storage', onStorage);
    window.addEventListener('storepilot:wishlist', onCustom);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('storepilot:wishlist', onCustom);
    };
  }, [refresh]);

  const has = useCallback((id: string) => ids.has(id) || isInWishlist(id), [ids]);

  const toggle = useCallback(
    (entry: Omit<WishlistEntry, 'addedAt'>) => {
      const saved = toggleWishlist(entry);
      refresh();
      return saved;
    },
    [refresh]
  );

  return { count: count || wishlistCount(), has, toggle, refresh };
}
