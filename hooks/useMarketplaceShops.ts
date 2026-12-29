import { useEffect, useState } from 'react';
import { storeSettingsService, type MarketplaceShopLink } from '@/services/storeSettingsService';

const FALLBACK: MarketplaceShopLink[] = [
  { id: 'amazon', label: 'Amazon', href: 'https://www.amazon.in/s?k=Annviya', customUrl: false },
  { id: 'flipkart', label: 'Flipkart', href: 'https://www.flipkart.com/search?q=Annviya', customUrl: false },
  { id: 'zepto', label: 'Zepto', href: 'https://www.zeptonow.com/search?query=Annviya', customUrl: false },
  { id: 'meesho', label: 'Meesho', href: 'https://www.meesho.com/search?q=Annviya', customUrl: false },
];

export function useMarketplaceShops() {
  const [shops, setShops] = useState<MarketplaceShopLink[]>(FALLBACK);

  useEffect(() => {
    let cancelled = false;
    storeSettingsService
      .getMarketplaces()
      .then((data) => {
        if (!cancelled && data.shops.length > 0) setShops(data.shops);
      })
      .catch(() => {
        if (!cancelled) setShops(FALLBACK);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return shops;
}
