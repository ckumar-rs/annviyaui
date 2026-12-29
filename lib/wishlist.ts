const KEY = 'storepilot:wishlist';

export type WishlistEntry = {
  id: string;
  name: string;
  slug?: string;
  imageUrl?: string;
  price?: number;
  salePrice?: number | null;
  category?: string;
  addedAt: number;
};

function read(): WishlistEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WishlistEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(entries: WishlistEntry[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY, JSON.stringify(entries.slice(0, 60)));
  window.dispatchEvent(new CustomEvent('storepilot:wishlist'));
}

export function getWishlist(): WishlistEntry[] {
  return read();
}

export function isInWishlist(id: string): boolean {
  return read().some((e) => e.id === id);
}

export function toggleWishlist(entry: Omit<WishlistEntry, 'addedAt'>): boolean {
  const list = read();
  const idx = list.findIndex((e) => e.id === entry.id);
  if (idx >= 0) {
    list.splice(idx, 1);
    write(list);
    return false;
  }
  list.unshift({ ...entry, addedAt: Date.now() });
  write(list);
  return true;
}

export function wishlistCount(): number {
  return read().length;
}
